# Hireflow Backend Overview

This document explains the structure, main modules, and request flow of the NestJS backend project.

## 1. Project Purpose

This backend powers the authentication and user-management flow for the Hireflow application. Its main responsibilities are:

- registering users
- verifying email addresses with OTPs
- logging in users
- issuing JWT access/refresh tokens
- storing and refreshing authentication sessions
- sending email verification messages

## 2. Tech Stack

The project is built with:

- NestJS for the server framework
- TypeScript for application logic
- Prisma ORM for database access
- PostgreSQL as the database
- JWT for authentication
- bcrypt for password hashing
- Nodemailer for email sending
- class-validator and class-transformer for DTO validation

## 3. Project Structure

```text
src/
  app.controller.ts          # Basic root endpoint
  app.module.ts              # Root application module
  app.service.ts             # Basic app service
  main.ts                    # Application bootstrap

  auth/
    auth.controller.ts       # Auth endpoints
    auth.module.ts           # Auth module wiring
    auth.service.ts          # Business logic for auth
    dto/
      login.dto.ts           # Login request validation
      register.dto.ts        # Registration request validation
      verify-email.dto.ts    # OTP verification validation

  mail/
    mail.module.ts           # Mail module
    mail.service.ts          # Email delivery logic

  prisma/
    prisma.module.ts         # Prisma module wiring
    prisma.service.ts        # Prisma client wrapper
```

## 4. Application Startup Flow

When the app starts:

1. The entry file [src/main.ts](src/main.ts) calls NestFactory to create the application.
2. The root module [src/app.module.ts](src/app.module.ts) is loaded.
3. The app imports the following modules:
   - AuthModule
   - MailModule
   - PrismaModule
4. The application enables global validation using ValidationPipe.
5. The server listens on the configured port (default: 3000).

## 5. Module Responsibilities

### AppModule

The root module ties together the application.

It imports:
- AuthModule
- MailModule
- PrismaModule

It also defines:
- AppController
- AppService

### AuthModule

This module owns the authentication experience. It wires together:
- AuthController
- AuthService
- PrismaModule
- MailModule
- JwtModule

### PrismaModule

This module provides the Prisma database client throughout the app.

It exports PrismaService so other modules can use it.

### MailModule

This module provides email functionality for sending OTP verification emails.

## 6. Authentication Workflow

The main auth workflow is implemented in [src/auth/auth.service.ts](src/auth/auth.service.ts).

### Register flow

1. A client sends a POST request to /auth/register.
2. The controller receives the request and forwards it to AuthService.
3. The service checks whether the email already exists.
4. If the email is new, it hashes the password with bcrypt.
5. A new user is created in the database through Prisma.
6. An OTP is generated and saved for that user.
7. An email containing the OTP is sent using MailService.
8. The API returns a success message.

### Verify-email flow

1. The client sends the email and OTP to /auth/verify-email.
2. The service looks up the user by email.
3. It finds the most recent OTP record for that user.
4. It validates that:
   - the OTP exists
   - the OTP is not expired
5. If valid, the user is marked as email-verified.
6. The OTP record is removed.

### Login flow

1. The client sends credentials to /auth/login.
2. The service checks whether the user exists.
3. It compares the provided password with the stored hash.
4. If the password matches and the email is verified, it creates JWT tokens.
5. The tokens are returned to the client.

### Refresh flow

1. The client sends a refresh token to /auth/refresh.
2. The service verifies the JWT.
3. It ensures the refresh token exists in the database.
4. It checks whether the token has expired.
5. If valid, it deletes the old token and issues a new token pair.

### Logout flow

1. The client sends a refresh token to /auth/logout.
2. The service removes the token from the database.
3. It returns a success response.

## 7. Controllers and Endpoints

The auth controller exposes these routes:

- POST /auth/register
- POST /auth/verify-email
- POST /auth/login
- POST /auth/refresh
- POST /auth/logout

These routes are defined in [src/auth/auth.controller.ts](src/auth/auth.controller.ts).

## 8. DTOs and Validation

DTOs live in [src/auth/dto](src/auth/dto).

They define the expected request payloads and use class-validator decorators to validate incoming data.

Example DTOs:
- RegisterDto
- LoginDto
- VerifyEmailDto

## 9. Prisma Models

The database schema is defined in [prisma/schema.prisma](prisma/schema.prisma).

### Models

- User
  - stores user profile and authentication status
- RefreshToken
  - stores JWT refresh tokens for sessions
- EmailVerification
  - stores OTPs used for email verification

### Enums

- Role
  - JOB_SEEKER
  - EMPLOYEE
  - ADMIN

## 10. Mail Service

The mail service is implemented in [src/mail/mail.service.ts](src/mail/mail.service.ts).

It uses Nodemailer to send OTP emails to users during registration.

## 11. Environment Configuration

The application depends on environment variables such as:

- DATABASE_URL
- JWT_ACCESS_SECRET
- JWT_REFRESH_SECRET
- JWT_ACCESS_EXPIRES_IN
- JWT_REFRESH_EXPIRES_IN
- MAIL_HOST
- MAIL_PORT
- MAIL_USER
- MAIL_PASS
- MAIL_FROM

These values are expected from the environment and are loaded through the runtime environment configuration.

## 12. Development Workflow

To run the project locally:

```bash
npm install
npx prisma generate
npx prisma db push
npm run start:dev
```

Typical development flow:

1. Make changes in the relevant module or DTO.
2. Run the app in watch mode.
3. Test endpoints with tools like Postman or curl.
4. Update Prisma schema if the database changes.
5. Apply changes with Prisma migration or db push as needed.

## 13. How the Codebase Fits Together

At a high level:

- Controllers receive requests.
- Services contain the business logic.
- DTOs validate inputs.
- PrismaService handles database operations.
- MailService handles outbound emails.
- JWT is used for secure authentication.

This structure keeps the code organized and makes it easier to extend the app with new features.

## 14. Suggested Next Improvements

Possible future improvements include:

- adding role-based access control
- adding password reset flow
- adding unit and integration tests
- separating configuration into a dedicated config module
- adding Swagger/OpenAPI documentation
