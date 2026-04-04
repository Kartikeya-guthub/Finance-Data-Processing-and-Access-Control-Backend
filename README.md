# Finance Data Processing and Access Control Backend

Production-style backend assessment project for a finance dashboard system.

This repository focuses on clean architecture, reliable business logic, strict access control, SQL-first analytics, and practical developer workflows.

## Live Links

- Live API: [https://finance-data-backend-ttrz.onrender.com](https://finance-data-backend-ttrz.onrender.com)
- Swagger UI: [https://finance-data-backend-ttrz.onrender.com/api-docs](https://finance-data-backend-ttrz.onrender.com/api-docs)
- OpenAPI JSON: [https://finance-data-backend-ttrz.onrender.com/openapi.json](https://finance-data-backend-ttrz.onrender.com/openapi.json)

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

- [1. System Overview](#1-system-overview)
- [2. Architecture](#2-architecture)
- [3. Role and Permission Matrix](#3-role-and-permission-matrix)
- [4. Setup (3 Commands)](#4-setup-3-commands)
- [5. Environment Variables](#5-environment-variables)
- [6. Project Structure](#6-project-structure)
- [7. API Reference](#7-api-reference)
- [8. Validation and Error Model](#8-validation-and-error-model)
- [9. Data Model](#9-data-model)
- [10. Security and Reliability Features](#10-security-and-reliability-features)
- [11. Testing Strategy](#11-testing-strategy)
- [12. Key Decisions](#12-key-decisions)
- [13. Assumptions and Trade-offs](#13-assumptions-and-trade-offs)
- [14. Final Submission Checklist](#14-final-submission-checklist)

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

### Component Diagram

```mermaid
flowchart TD
		C[Client\nWeb/Postman/Jest] --> A[Express App\nsrc/app.js]
		A --> M1[Auth Middleware\nJWT verify]
		A --> M2[RBAC Middleware\nPermission checks]
		A --> M3[Rate Limiter\n/api]
		A --> M4[Idempotency Middleware\nPOST /api/records]

		A --> R[Routes]
		R --> CT[Controllers]
		CT --> S[Services\nValidation + Business Rules]
		S --> REPO[Repositories\nSQL access layer]
		REPO --> DB[(PostgreSQL)]

		DB --> T1[roles]
		DB --> T2[users]
		DB --> T3[categories]
		DB --> T4[financial_records]
		DB --> T5[audit_logs]
```

### Request Lifecycle (Protected Write API)

```mermaid
sequenceDiagram
		participant U as Client
		participant X as Express
		participant AU as Auth Middleware
		participant RB as RBAC Middleware
		participant ID as Idempotency Middleware
		participant C as Controller
		participant S as Service
		participant R as Repository
		participant P as PostgreSQL

		U->>X: POST /api/records
		X->>AU: Verify Bearer token
		AU-->>X: req.user
		X->>RB: Check create:records permission
		RB-->>X: allow/deny
		X->>ID: Check Idempotency-Key
		ID-->>X: replay or continue
		X->>C: route handler
		C->>S: createRecord(payload, user, ip)
		S->>R: insert + fetch joined row
		R->>P: SQL queries
		P-->>R: persisted record
		R-->>S: DB row
		S-->>C: API response shape
		C-->>U: 201 Created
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
npm run migrate
npm run seed
npm start
```

API base URL: [http://localhost:3000](http://localhost:3000)

Live deployment URL: [https://finance-data-backend-ttrz.onrender.com](https://finance-data-backend-ttrz.onrender.com)

Swagger docs:

- Local: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)
- Live: [https://finance-data-backend-ttrz.onrender.com/api-docs](https://finance-data-backend-ttrz.onrender.com/api-docs)
- OpenAPI JSON: [https://finance-data-backend-ttrz.onrender.com/openapi.json](https://finance-data-backend-ttrz.onrender.com/openapi.json)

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
		swagger.js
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

Example success response (`POST /api/auth/login`):

```json
{
	"success": true,
	"message": "Logged in successfully",
	"data": {
		"token": "<jwt_token>",
		"user": {
			"id": "8d65d3d3-7fb1-4d2e-bf28-ecefd0b1b9db",
			"name": "Admin User",
			"email": "admin@finance.com",
			"role": "admin",
			"roleId": "f1dc8e89-e801-4189-9f6a-0220eca8fca3",
			"status": "active"
		}
	}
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

Example success response (`GET /api/dashboard/summary`):

```json
{
	"success": true,
	"message": "Dashboard summary retrieved successfully",
	"data": {
		"totalIncome": 450000,
		"totalExpenses": 280000,
		"netBalance": 170000,
		"recordCount": 47
	}
}
```

### Audit Logs (Admin-only)

- `GET /api/audit-logs?entity=financial_record&from=2026-01-01&page=1&limit=20`

Example success response (`GET /api/records?type=expense&page=1&limit=2`):

```json
{
	"success": true,
	"message": "Records retrieved successfully",
	"data": [
		{
			"id": "eb331791-d834-4f93-9328-ffcfbe01d6c6",
			"createdBy": "9dce9762-4be0-4424-a024-aeecf5814af4",
			"createdByName": "Admin User",
			"amount": 1450,
			"type": "expense",
			"categoryId": "6f6bb902-bfb3-454c-aecf-725f20f4c568",
			"categoryName": "Rent",
			"date": "2026-03-01",
			"notes": "March rent",
			"status": "active",
			"createdAt": "2026-03-01T00:00:00.000Z",
			"updatedAt": "2026-03-01T00:00:00.000Z"
		}
	],
	"metadata": {
		"page": 1,
		"limit": 2,
		"total": 17,
		"pages": 9
	}
}
```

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
