# Quran System API

Backend API for the Quran management system. **NestJS 10 + TypeScript + MongoDB (Mongoose)**, with Zod validation, JWT auth and dynamic role/permission access control. MongoDB is the only external dependency.

## Quick start

```bash
cd api
cp .env.example .env      # then fill in the values (a working .env is already present for local dev)
npm install
npm run dev               # watch mode on http://localhost:4000
```

- Swagger UI: `http://localhost:4000/docs` (non-production only)
- On first boot the seeder creates the permission catalog, the 5 default roles, and an **Owner** user from the `OWNER_*` env vars (default `owner` / `ChangeMe123!` — change it immediately).

### Scripts

| script | purpose |
| --- | --- |
| `npm run dev` | start in watch mode |
| `npm run build` | compile to `dist/` |
| `npm run start:prod` | run the compiled server |
| `npm run seed` | run the idempotent seeder standalone |
| `npm run lint` / `npm run format` | eslint / prettier |

## Architecture

```
src/
  config/        env validation (zod) + per-domain config (database, jwt, cors, openapi)
  core/          cross-cutting: guards, pipes, decorators, filter, interceptor, seeder
  models/        shared Mongoose schemas (permission, role, user, branch, shift, course, student)
  shared/        enums, permission catalog, hash service, pagination + ObjectId helpers
  features/      one folder per module: <name>.{dto,service,controller,module}.ts
```

Request flow: `JwtAuthGuard` (verifies the access token, loads the user + role + permissions onto `request.user`) → `PermissionsGuard` (enforces `@RequirePermissions(...)`; Owner bypasses) → `ZodValidationPipe`/`ZodQueryPipe`/`ZodParamPipe` → controller → service. All errors flow through `AppExceptionFilter` into a consistent `{ error: { code, message, details? } }` envelope.

## Auth

- `POST /api/auth/login` — `{ username, password }` → `{ user, tokens }`. Also sets an httpOnly `refresh_token` cookie.
- `POST /api/auth/refresh` — refresh token from cookie or body → new token pair.
- `POST /api/auth/logout` / `POST /api/auth/logout-all` — clear cookie / invalidate every session (bumps `tokenVersion`).
- `POST /api/auth/change-password`, `GET /api/auth/me`.

Access tokens are short-lived (15m); they carry a `tokenVersion` checked against the user on every request, so password changes and logout-all revoke outstanding tokens immediately.

## Roles & permissions (dynamic RBAC)

Every staff member is a `User` linked to a `Role`; a `Role` holds a list of `Permission`s. Permission codes are `VERB.RESOURCE` (e.g. `CREATE.STUDENT`). Routes declare what they need with `@RequirePermissions('CREATE.STUDENT')`. The **Owner** role is `isSuperAdmin` and bypasses all checks.

Default seeded roles: **Owner** (all), **Admin**, **Supervisor**, **Teacher**, **Accountant**. Manage roles at `/api/roles`; the full grouped catalog is at `GET /api/roles/permissions`.

## Modules (Pass 1)

| Resource | Base route | Notes |
| --- | --- | --- |
| Auth | `/api/auth` | login / refresh / me / change-password |
| Users (staff) | `/api/users` | CRUD; assign role + branches |
| Roles | `/api/roles` | CRUD + permission catalog |
| Branches | `/api/branches` | CRUD; **shifts** nested at `/:branchId/shifts` |
| Shifts | `/api/branches/:branchId/shifts` | carry `registrationFee` (once) + monthly `subscriptionFee` |
| Courses | `/api/courses` | CRUD; `duration` + `durationUnit` |
| Students | `/api/students` | CRUD + lifecycle: accept / reject / fire / reactivate / graduate |

A student is assigned to a **branch**, a **shift** (which defines the fees), an **admin** (User) and a **teacher** (User). `registrationFeePaid` on the student enforces the "registration fee collected once per student" rule.

## Roadmap (Pass 2 — not yet built)

Enrollments, payments (one-time registration fee + monthly subscription collection), scholarships (waive a subscription with a reason), and reports. The permission codes for these (`CREATE.ENROLLMENT`, `COLLECT.SUBSCRIPTION`, `GRANT.SCHOLARSHIP`, `READ.REPORTS`, …) are already seeded.
