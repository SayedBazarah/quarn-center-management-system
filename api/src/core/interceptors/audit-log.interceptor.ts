import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Observable, tap } from 'rxjs';

import { ActivityLog } from '../../models/activity-log.schema';
import { User } from '../../models/user.schema';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';

/**
 * Global audit-log interceptor. Records one ActivityLog entry per write
 * (POST/PATCH/DELETE) made by an authenticated actor, and bumps the actor's
 * `lastActiveAt` on every request — both fire-and-forget so the actual
 * request latency is unaffected.
 *
 * The `action` field on the log mirrors the route's @RequirePermissions code
 * when available (e.g. `CREATE.STUDENT`, `COLLECT.SUBSCRIPTION`) — that's
 * the most stable identifier we have for what the route does. For routes
 * without a permission declaration (e.g. logout) we fall back to
 * `${METHOD} ${path}`.
 *
 * Read traffic (GET) is intentionally not logged — the staff reports care
 * about state changes, not browsing.
 */
@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    @InjectModel(ActivityLog.name) private readonly activityLogModel: Model<ActivityLog>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') return next.handle();

    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const actor = req?.user as { id?: string; sub?: string } | undefined;
    const actorId = actor?.id ?? actor?.sub;

    // Update lastActiveAt for any authenticated request — cheap, fire-and-forget.
    if (actorId) {
      this.userModel
        .updateOne({ _id: actorId }, { $set: { lastActiveAt: new Date() } })
        .exec()
        .catch(() => {
          /* swallow — last-active is best-effort */
        });
    }

    const method: string = req.method;
    const isWrite = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
    const path: string = req.originalUrl?.split('?')[0] ?? req.url ?? '';
    const isAuthRoute = path.startsWith('/api/auth');

    if (!isWrite || !actorId || isAuthRoute) {
      return next.handle();
    }

    const permissions: string[] | undefined = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const action = permissions?.[0] ?? `${method} ${path}`;
    const resource = extractResource(path);
    const resourceId = parseObjectId(req.params?.id);

    const write = (status: number) => {
      this.activityLogModel
        .create({
          actorId: new Types.ObjectId(actorId),
          action,
          resource,
          resourceId,
          method,
          path,
          status,
          ip: req.ip,
        })
        .catch(() => {
          /* swallow — audit failures must not break user requests */
        });
    };

    return next.handle().pipe(
      tap({
        next: () => write(res.statusCode ?? 200),
        error: (err) => write(err?.status ?? err?.statusCode ?? 500),
      }),
    );
  }
}

// ---------------------------------------------------------------------------

/**
 * From `/api/students/123/accept` → `student`. Just the segment AFTER `/api/`,
 * singularized loosely. Good enough for grouping in reports.
 */
function extractResource(path: string): string {
  const m = path.match(/^\/api\/([^/?]+)/);
  if (!m) return '';
  const head = m[1];
  // Lightweight singular: drop a trailing 's' for the common cases. Keeps
  // odd cases as-is (we control the routes, so this is fine).
  return head.endsWith('s') ? head.slice(0, -1) : head;
}

function parseObjectId(value: unknown): Types.ObjectId | null {
  if (typeof value !== 'string') return null;
  if (!Types.ObjectId.isValid(value)) return null;
  return new Types.ObjectId(value);
}
