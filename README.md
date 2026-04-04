# Finance Data Processing and Access Control Backend

Production-style backend assessment project for a finance dashboard system.

This repository focuses on clean architecture, reliable business logic, strict access control, SQL-first analytics, and practical developer workflows.

## Quick Snapshot

| Area | Status | Notes |
|---|---|---|
| User and role management | Complete | Admin-managed user lifecycle |
| Financial records CRUD | Complete | Soft delete + active-only reads |
| Filters, search, pagination | Complete | Dynamic SQL query construction |
| Dashboard analytics | Complete | Aggregations computed in SQL |
| RBAC + authentication | Complete | JWT + permission middleware |
| Validation and error handling | Complete | Zod + structured HTTP errors |
| Audit logging | Complete | Write actions + denied access events |
| Rate limiting + idempotency | Complete | API limiter + POST idempotency key support |
| Automated testing | Complete | Jest + Supertest focused integration suites |

## Table of Contents

1. System Overview
2. Architecture
3. Role and Permission Matrix
4. Setup (3 Commands)
5. Environment Variables
6. Project Structure
7. API Reference
8. Validation and Error Model
9. Data Model
10. Security and Reliability Features
11. Testing Strategy
12. Key Decisions
13. Assumptions and Trade-offs
14. Final Submission Checklist

## 1. System Overview

This backend supports three user roles interacting with financial records:

- Viewer: read-only access to records and dashboard data
- Analyst: same current runtime permissions as viewer (intentional and documented)
- Admin: full management of users and financial records

Core capabilities:

- JWT auth and permission-based RBAC
- User management APIs
- Financial record create/read/update/delete (soft delete)
- Filtering, search, and pagination
- Dashboard summary, category totals, trends, and recent activity
- Audit logs for important state changes
- Idempotent financial create flow on retries
- API-wide rate limiting

## 2. Architecture

```text
Client (Web/Postman/Test Runner)
	|
	v
Express API
	- JSON parser
	- Rate limiter (/api)
	- Route-level middlewares
			- authenticate (JWT)
			- authorize (RBAC)
			- idempotency (POST /api/records)
	|
	v
Controllers (thin transport layer)
	|
	v
Services (validation + business rules + orchestration)
	|
	v
Repositories (SQL only)
	|
	v
PostgreSQL
	- roles
	- users
	- categories
	- financial_records
	- audit_logs
```

Design principle:

- HTTP details stay in controllers and middleware.
- Business rules stay in services.
- SQL stays in repositories.

## 3. Role and Permission Matrix

| Role | Read Records | Create Record | Update Record | Delete Record | Read Dashboard | Manage Users | Read Audit Logs |
|---|---|---|---|---|---|---|---|
| viewer | Yes | No | No | No | Yes | No | No |
| analyst | Yes | No | No | No | Yes | No | No |
| admin | Yes | Yes | Yes | Yes (soft delete) | Yes | Yes | Yes |

Analyst vs viewer design note:

- In this implementation, analyst and viewer intentionally have the same permissions.
- Reason: assignment allows role-model flexibility, and both roles need insight access via record and summary reads.
- Future extension: add analyst-only capability such as exports/reports without changing architecture.

## 4. Setup (3 Commands)

```bash
docker-compose up -d
npm install
npm run migrate ; npm run seed ; npm start
```

API base URL: `http://localhost:3000`

## 5. Environment Variables

Create `.env`:

```env
DATABASE_URL=postgres://admin:secret@localhost:5432/finance_db
JWT_SECRET=replace_with_secure_secret
PORT=3000
```

## 6. Project Structure

```text
src/
	app.js
	config/
		db.js
	middlewares/
		auth.middleware.js
		rbac.middleware.js
		idempotency.middleware.js
		error.middleware.js
	routes/
		auth.routes.js
		user.routes.js
		record.routes.js
		dashboard.routes.js
		audit.routes.js
	controllers/
		auth.controller.js
		user.controller.js
		record.controller.js
		dashboard.controller.js
		audit.controller.js
	services/
		auth.service.js
		user.service.js
		record.service.js
		dashboard.service.js
		audit.service.js
	repositories/
		user.repository.js
		record.repository.js
		dashboard.repository.js
		audit.repository.js
	validations/
		auth.validation.js
		user.validation.js
		record.validation.js
	utils/
		asyncHandler.js
		errors.js
		response.js
	db/
		migrate.js
		seed.js

database/
	schema.sql

tests/
	rbac.test.js
	dashboard-audit.test.js
```

## 7. API Reference

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`

Example:

```http
POST /api/auth/login
Content-Type: application/json

{
	"email": "admin@finance.com",
	"password": "Admin@123"
}
```

### Users (Admin-only)

- `POST /api/users`
- `GET /api/users`
- `GET /api/users/:id`
- `PATCH /api/users/:id/role`
- `PATCH /api/users/:id/status`
- `DELETE /api/users/:id` (soft delete)

### Records

- `POST /api/records` (admin-only, idempotency-aware)
- `GET /api/records` (all authenticated roles)
- `GET /api/records/:id` (all authenticated roles)
- `PATCH /api/records/:id` (admin-only)
- `DELETE /api/records/:id` (admin-only, soft delete)

Filtering example:

```http
GET /api/records?type=expense&category_id=<uuid>&from=2026-01-01&to=2026-03-31&search=salary&page=1&limit=20
Authorization: Bearer <token>
```

### Dashboard (read:summaries)

- `GET /api/dashboard/summary`
- `GET /api/dashboard/by-category`
- `GET /api/dashboard/trends?period=monthly&year=2026`
- `GET /api/dashboard/recent?limit=5`

### Audit Logs (Admin-only)

- `GET /api/audit-logs?entity=financial_record&from=2026-01-01&page=1&limit=20`

## 8. Validation and Error Model

Validation:

- Zod schemas at service boundaries for body/query/path validation.

Status codes used intentionally:

- `400` invalid payload/query
- `401` invalid or missing auth token
- `403` permission denied
- `404` resource not found
- `409` conflict (for example duplicate email)

Response shape:

```json
{
	"success": true,
	"message": "...",
	"data": {},
	"metadata": {}
}
```

```json
{
	"success": false,
	"message": "...",
	"error": null
}
```

## 9. Data Model

Main tables:

- `roles`
- `users`
- `categories`
- `financial_records`
- `audit_logs`

Important schema choices:

- UUID primary keys (`gen_random_uuid()`)
- `DECIMAL(15,2)` for monetary amounts
- Record type check constraint (`income`, `expense`)
- Soft delete with `status` column
- JSONB snapshots (`old_value`, `new_value`) in audit logs

Record indexing:

- `financial_records.type`
- `financial_records.date`
- `financial_records.category_id`
- `financial_records.status`

## 10. Security and Reliability Features

- JWT authentication middleware for protected APIs
- Permission-based RBAC middleware
- API-wide rate limiting (`/api`, 100 req / 15 min)
- Idempotency middleware for `POST /api/records`
- Soft delete behavior for user/record lifecycle
- Audit logging for critical actions, including denied permission attempts

Idempotency caveat:

- Idempotency uses in-memory store - Redis in production.

## 11. Testing Strategy

Primary command:

```bash
npm test
```

Framework:

- Jest + Supertest integration tests

Focused high-signal coverage:

- viewer cannot create record -> 403
- invalid token -> 401
- negative amount rejected -> 400
- soft deleted record not listed
- dashboard totals match records
- dashboard and audit route behavior checks

Legacy script:

- `test-phase15.js` retained for manual phase walkthrough compatibility

## 12. Key Decisions

1. Use `DECIMAL` for money to maintain financial precision.
2. Use soft delete to preserve traceability and auditability.
3. Keep business rules in services, SQL in repositories.
4. Compute dashboard analytics in SQL for correctness and performance.
5. Add idempotency protection for financial write retries.

## 13. Assumptions and Trade-offs

Assumptions:

1. Roles are pre-seeded (`viewer`, `analyst`, `admin`).
2. Client supplies valid UUIDs where required.
3. Trends currently support monthly period.

Trade-offs:

1. In-memory idempotency is simple but not distributed-safe.
2. Layered architecture is more verbose but easier to maintain.
3. Permission-denied audit logging is best-effort and non-blocking.

## 14. Final Submission Checklist

- [x] `docker-compose up` works
- [x] `npm run migrate` works
- [x] `npm run seed` works
- [x] All seeded users can login
- [x] Viewer is blocked from protected write routes
- [x] Dashboard returns aggregated SQL-backed data
- [x] README clearly explains architecture, decisions, assumptions, and trade-offs
