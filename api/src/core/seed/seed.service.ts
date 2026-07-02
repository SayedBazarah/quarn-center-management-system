import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Permission } from '../../models/permission.schema';
import { Role } from '../../models/role.schema';
import { User } from '../../models/user.schema';
import { PERMISSIONS, PermissionCode } from '../../shared/permissions';
import { HashService } from '../../shared/services/hash.service';
import { DEFAULT_ROLES } from './default-roles';

/**
 * Idempotent bootstrap. Runs on every startup to guarantee the permission
 * catalog, the default roles, and an Owner user exist. Safe to run repeatedly —
 * everything is upserted, and non-owner role permissions are only set on insert
 * so manual edits survive.
 */
@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(Permission.name) private readonly permissionModel: Model<Permission>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly hashService: HashService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.run();
  }

  async run(): Promise<void> {
    const permissionIds = await this.seedPermissions();
    await this.seedRoles(permissionIds);
    await this.reconcileRolePermissions(permissionIds);
    await this.seedOwnerUser();
  }

  private async seedPermissions(): Promise<Map<string, Types.ObjectId>> {
    await Promise.all(
      PERMISSIONS.map((p) =>
        this.permissionModel.updateOne(
          { code: p.code },
          { $set: { name: p.name, group: p.group } },
          { upsert: true },
        ),
      ),
    );
    const all = await this.permissionModel.find().select('code').lean();
    this.logger.log(`Seeded ${all.length} permissions`);
    return new Map(all.map((p: any) => [p.code, p._id as Types.ObjectId]));
  }

  private async seedRoles(permissionIds: Map<string, Types.ObjectId>): Promise<void> {
    const allIds = [...permissionIds.values()];

    for (const def of DEFAULT_ROLES) {
      const ids = def.isSuperAdmin
        ? allIds
        : def.permissions
            .map((code) => permissionIds.get(code))
            .filter((id): id is Types.ObjectId => !!id);

      if (def.isSuperAdmin) {
        // Keep Owner permissions fully in sync with the catalog.
        await this.roleModel.updateOne(
          { name: def.name },
          {
            $set: {
              description: def.description,
              isSuperAdmin: true,
              isSystem: true,
              permissions: ids,
            },
          },
          { upsert: true },
        );
      } else {
        await this.roleModel.updateOne(
          { name: def.name },
          {
            $set: { isSystem: true },
            $setOnInsert: { description: def.description, permissions: ids, isSuperAdmin: false },
          },
          { upsert: true },
        );
      }
    }
    this.logger.log(`Seeded ${DEFAULT_ROLES.length} default roles`);
  }

  /**
   * Reconciles role permissions for capability changes made AFTER a role was
   * first seeded. Non-owner role permissions are only set `$setOnInsert`, so
   * neither newly added defaults nor revoked ones reach an already-seeded
   * install via `seedRoles`. This forces the listed grants/revocations on every
   * boot so the access model converges — it is the migration path for the
   * approval feature (Supervisor became a create-only role; Teacher lost
   * enrollment writes). Codes NOT listed here are left untouched, so unrelated
   * manual permission edits survive.
   */
  private async reconcileRolePermissions(
    permissionIds: Map<string, Types.ObjectId>,
  ): Promise<void> {
    // Permissions a role must HAVE.
    const grants: Record<string, PermissionCode[]> = {
      // Admin gains the dedicated re-review capability (the /review endpoint moved
      // off ACCEPT.STUDENT onto REVIEW.STUDENT).
      Admin: ['REVIEW.STUDENT'],
      // Supervisor can resubmit (re-review) their own rejected students.
      Supervisor: ['CREATE.STUDENT', 'REVIEW.STUDENT', 'CREATE.ENROLLMENT', 'UPDATE.ENROLLMENT'],
      // Teacher can now register + edit students (both go through the
      // pendingChange/PENDING approval flow in StudentsService) AND mark
      // attendance for students they actively teach. They may also enroll a
      // student in a course/level (CREATE.ENROLLMENT — created PENDING, awaits
      // an approver, same as a Supervisor) which needs READ.USER to populate the
      // enroll dialog's admin/teacher dropdowns.
      Teacher: [
        'CREATE.STUDENT',
        'UPDATE.STUDENT',
        'MARK.ATTENDANCE',
        'READ.REPORTS',
        'CREATE.ENROLLMENT',
        'READ.USER',
      ],
      // The financial report is restricted to Accountant (+ Owner via
      // super-admin) — added after the role was first seeded.
      Accountant: ['READ.FINANCE'],
    };

    // Also reconcile MARK.ATTENDANCE for Admin + Supervisor (added later than
    // their original seed). Merge into the existing grant entries.
    grants.Admin = [...(grants.Admin ?? []), 'MARK.ATTENDANCE'];
    grants.Supervisor = [...(grants.Supervisor ?? []), 'MARK.ATTENDANCE'];
    // Permissions a role must NOT have (revoked by the approval model).
    const revokes: Record<string, PermissionCode[]> = {
      // Only Admin/Owner approve now.
      Supervisor: ['ACCEPT.STUDENT', 'ACCEPT.ENROLLMENT'],
      // Teachers may enroll students (CREATE.ENROLLMENT, approval-gated) and add
      // notes, but they don't reassign or remove enrollments and never gain
      // ACCEPT.STUDENT.
      Teacher: ['UPDATE.ENROLLMENT', 'DELETE.ENROLLMENT', 'ACCEPT.STUDENT'],
      // Payments/subscriptions are Accountant/Owner only — Admin no longer sees
      // the Subscriptions page or the student Payments tab.
      Admin: ['READ.PAYMENT'],
    };

    const toIds = (codes: PermissionCode[] = []) =>
      codes.map((code) => permissionIds.get(code)).filter((id): id is Types.ObjectId => !!id);

    // Permissions removed from the catalog entirely (the Levels feature was
    // merged into Courses). Pull any lingering ones from every non-owner role so
    // the access model converges on existing installs. (On a fresh DB these docs
    // don't exist, so this is a no-op.)
    const removedCodes = ['CREATE.LEVEL', 'READ.LEVEL', 'UPDATE.LEVEL', 'DELETE.LEVEL'];
    const removedIds = removedCodes
      .map((code) => permissionIds.get(code))
      .filter((id): id is Types.ObjectId => !!id);
    if (removedIds.length) {
      await this.roleModel.updateMany(
        { isSuperAdmin: { $ne: true } },
        { $pull: { permissions: { $in: removedIds } } },
      );
    }

    const roleNames = new Set([...Object.keys(grants), ...Object.keys(revokes)]);
    for (const roleName of roleNames) {
      const addIds = toIds(grants[roleName]);
      const removeIds = toIds(revokes[roleName]);
      if (addIds.length === 0 && removeIds.length === 0) continue;

      // $addToSet and $pull can't touch the same field in one update, so split.
      if (addIds.length) {
        await this.roleModel.updateOne(
          { name: roleName, isSuperAdmin: { $ne: true } },
          { $addToSet: { permissions: { $each: addIds } } },
        );
      }
      if (removeIds.length) {
        await this.roleModel.updateOne(
          { name: roleName, isSuperAdmin: { $ne: true } },
          { $pull: { permissions: { $in: removeIds } } },
        );
      }
    }
  }

  private async seedOwnerUser(): Promise<void> {
    const ownerRole = await this.roleModel.findOne({ isSuperAdmin: true }).lean();
    if (!ownerRole) {
      this.logger.warn('No super-admin role found; skipping owner user seed');
      return;
    }

    const username = (this.configService.get<string>('OWNER_USERNAME') ?? 'owner').toLowerCase();
    const existing = await this.userModel.findOne({ username });
    if (existing) return;

    const password = this.configService.get<string>('OWNER_PASSWORD') ?? 'ChangeMe123!';
    await this.userModel.create({
      name: this.configService.get<string>('OWNER_NAME') ?? 'System Owner',
      username,
      email: this.configService.get<string>('OWNER_EMAIL'),
      phone: this.configService.get<string>('OWNER_PHONE'),
      password: await this.hashService.hash(password),
      roleId: ownerRole._id,
      isActive: true,
    });

    this.logger.log(`Created owner user "${username}". Change its password after first login.`);
  }
}
