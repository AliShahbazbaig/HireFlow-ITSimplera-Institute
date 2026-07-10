# HireFlow Backend

NestJS backend for HireFlow — auth, job postings, applications, and admin moderation.

## Tech Stack

NestJS, TypeScript, Prisma, PostgreSQL, JWT, bcrypt, Nodemailer, Supabase Storage, class-validator, Swagger.

## Project Structure

```text
src/
  app.module.ts
  main.ts

  auth/
    auth.controller.ts
    auth.service.ts
    dto/ (register, login, verify-email)

  jobs/
    jobs.controller.ts
    jobs.service.ts
    dto/ (create-job, update-job)

  applications/
    applications.controller.ts
    applications.service.ts

  admin/
    admin.controller.ts

  common/
    decorators/ (roles.decorator.ts, current-user.decorator.ts)
    guards/ (roles.guard.ts)

  auth/gard/
    jwt-auth.gard.ts        # note: nonstandard spelling, intentional

  supabase/
    supabase.module.ts
    supabase.service.ts

  mail/
    mail.service.ts

  prisma/
    prisma.service.ts
```

## Prisma Models

- **User** — profile, role, verification status
- **RefreshToken** — JWT refresh sessions
- **EmailVerification** — OTP records
- **Job** — postings, owned by EMPLOYEE, status-gated
- **Application** — job applications, `resumePath`, unique on `[jobId, applicantId]`

### Enums

- `Role`: JOB_SEEKER, EMPLOYEE, ADMIN
- `JobType`
- `JOBSTATUS`: PENDING, APPROVED, REJECTED (etc.)
- `ApplicationStatus`

> Note: `requriments` field typo is intentional — baked into schema, fixing it needs a migration.

## Auth Module (Week 1)

Endpoints:
- `POST /auth/register`
- `POST /auth/verify-email`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

Flow: register → hash password → create user → generate OTP → email OTP → verify → issue JWT access/refresh pair on login → refresh rotates tokens → logout deletes refresh token from DB.

## RBAC Infrastructure (Week 2)

- `@Roles(...roles)` decorator (`SetMetadata`) — `src/common/decorators`
- `RolesGuard` (`Reflector`-based) — checks route roles against `user.role`
- `@CurrentUser()` — returns `user.userId` from JWT payload
- Guards stacked per route: `@UseGuards(JwtAuthGuard, RolesGuard)`

## Jobs Module (Week 2)

- `JobsService`: `findAll` (paginated, filterable), `create`, `update`/`remove` (ownership-checked), `findAllForAdmin`, `updateStatus`
- Jobs start `PENDING`, only visible publicly once `APPROVED` by admin
- `JobsModule` exports `JobsService` for use in `AdminModule`

## Applications Module (Week 2)

- `POST /jobs/:id/apply` — `FileInterceptor('resume')` + `ParseFilePipe` (max 2MB, pdf/doc/docx only)
- `GET /jobs/:id/applications` — employer-only, ownership-checked
- Resumes stored in private Supabase bucket (`resumes`); `resumePath` saved in DB, not raw URL
- `SupabaseService`: `uploadResume`, `getSignedUrl` (1hr expiry)

## Admin Module (Week 2)

- `GET /admin/jobs` — all jobs, any status
- `PATCH /admin/jobs/:id/status` — approve/reject
- Both guarded with `@Roles(Role.ADMIN)`

## Global Config (Week 2)

- `ValidationPipe`: `whitelist`, `forbidNonWhitelisted`, `transform`, `enableImplicitConversion`
- Swagger: `@ApiBearerAuth()`, `@ApiOperation()` on all protected routes; `@ApiConsumes('multipart/form-data')` + `@ApiBody` (binary schema) on the apply endpoint only

## Environment Variables

```
DATABASE_URL
JWT_ACCESS_SECRET
JWT_REFRESH_SECRET
JWT_ACCESS_EXPIRES_IN
JWT_REFRESH_EXPIRES_IN
MAIL_HOST / MAIL_PORT / MAIL_USER / MAIL_PASS / MAIL_FROM
SUPABASE_URL
SUPABASE_KEY
```

## Local Dev

```bash
npm install
npx prisma generate
npx prisma db push
npm run start:dev
```

## Not Yet Implemented

- Google OAuth
- Resend-OTP endpoint with rate limiting