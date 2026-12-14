# RentEase

RentEase is a PG/hostel management REST API for owners and tenants. Owners manage tenants, rooms, rent records, and complaints. Tenants can view their own records and raise complaints.

## Tech stack

- Node.js 18+
- Express 4
- Mongoose 8
- JSON Web Tokens
- bcryptjs
- dotenv
- nodemon for development

## Folder structure

```text
rentease/
  config/ models/ controllers/ routes/ middleware/ utils/
  postman/ uploads/ logs/
  server.js package.json .env.example README.md
```

## Setup

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and replace all placeholders.
4. Start MongoDB access, ensuring the database user and network allow the server.
5. Run `npm run dev`.

## Environment variables

| Variable | Purpose |
|---|---|
| PORT | HTTP port |
| MONGO_URI | MongoDB connection URI |
| MONGO_DNS_SERVERS | Optional comma-separated DNS server IPs when Node cannot resolve Atlas SRV records |
| JWT_SECRET | JWT signing secret, at least 32 characters |
| JWT_EXPIRES_IN | JWT lifetime, for example `7d` |
| OWNER_NAME | Seeded owner name |
| OWNER_EMAIL | Seeded owner email |
| OWNER_PASSWORD | Seeded owner password |
| NODE_ENV | `development` or `production` |

## Run and seed

```bash
npm run dev
node utils/seedOwner.js
```

The seed script is idempotent and ensures the configured owner account exists.

## Start here: how a request works

The project is an API-only application. It does not include a browser frontend; call its endpoints with Postman or another HTTP client. By default, the API is available at `http://localhost:5000/api`.

```text
Postman / HTTP client
  -> server.js (parse request, log request, mount /api)
  -> routes/ (match method and URL)
  -> middleware/ (check token, role, ownership, and input)
  -> controllers/ (perform the operation)
  -> models/ (read or write MongoDB documents)
  -> JSON response (or the shared error handler)
```

Start reading code in this order:

1. `server.js` starts the app and connects to MongoDB.
2. `routes/index.js` mounts each route group under `/api`.
3. A file in `routes/` shows the URL, HTTP method, and middleware order.
4. The route's controller reads/writes data through `models/`.
5. `middleware/authMiddleware.js`, `roleMiddleware.js`, and `ownershipMiddleware.js` explain access checks.

## Login, registration, and permissions

1. `POST /api/auth/register` validates the basic fields and creates a **tenant** account. Passwords are hashed by `models/User.js`. Registration does not let the caller choose a role.
2. `POST /api/auth/login` checks the email and password, then returns a JWT.
3. Send that JWT on protected requests as `Authorization: Bearer <token>`.
4. `protect` verifies the token, loads the current user from MongoDB, and sets `req.user`.
5. `authorize('owner')` or `authorize('tenant')` checks the loaded user's role. Ownership middleware/data filters limit tenants to their own records.

The owner account is **not** registered through the public registration endpoint. After configuring `.env`, create or verify it with `node utils/seedOwner.js`; this script uses `OWNER_NAME`, `OWNER_EMAIL`, and `OWNER_PASSWORD`. The server does not seed an owner automatically.

Important tenant setup: a tenant first registers a login account, then the owner creates a tenant record using the **same email**. The matching email links the two records. Until they are linked, the tenant can log in and call `/api/auth/me`, but tenant-specific rent and complaint operations cannot find their tenant record.

There is no logout API: JWTs are stateless, so logging out means clearing the token in the client. The API also has no password-reset or public owner-registration route.

## API route catalog

All API routes start with `/api`. Every non-public route needs the bearer header above; the access column shows which role is allowed.

| Method and path | Who can call it | What it does / useful input |
|---|---|---|
| `GET /api/health` | Public | Confirms the API is responding. |
| `POST /api/auth/register` | Public | Creates a tenant login. JSON: `name`, `email`, `password`; `phone` is optional. |
| `POST /api/auth/login` | Public | Logs in with `email` and `password`; returns a JWT. |
| `GET /api/auth/me` | Token required | Returns the authenticated user. |
| `POST /api/tenants` | Owner | Creates a tenant record; optionally assign a `room`. Required: `name`, `email`, `phone`, `rentAmount`. |
| `GET /api/tenants` | Owner | Lists tenants. Optional query: `search`, `status`, `room`, `sort`, `page`, `limit`. |
| `GET /api/tenants/:id` | Owner or that tenant | Gets one tenant record. |
| `PUT /api/tenants/:id` | Owner | Updates tenant fields such as `phone`, `room`, `rentAmount`, or `status`. |
| `DELETE /api/tenants/:id` | Owner | Soft-deletes the tenant (does not physically remove the record). |
| `POST /api/tenants/:id/id-proof` | Owner | Saves proof from JSON `fileName` and base64 `base64Data`; optional `mimeType`. Stored under local `uploads/`. |
| `POST /api/rooms` | Owner | Creates a room. Required: `roomNumber`, `capacity`, `monthlyRent`; optional `floor`. |
| `GET /api/rooms` | Owner | Lists rooms. |
| `GET /api/rooms/:id` | Owner | Gets one room. |
| `PUT /api/rooms/:id` | Owner | Updates a room. |
| `DELETE /api/rooms/:id` | Owner | Deletes a room. |
| `POST /api/rent` | Owner | Creates a rent record. JSON: `tenant` (tenant record ID), `month` (`YYYY-MM`), positive `amount`, and valid `dueDate`. |
| `GET /api/rent` | Owner or tenant | Lists rent records. Tenants only see their own; optional query: `tenant` (owner), `status`, `month`, `sort`, `page`, `limit`. |
| `GET /api/rent/summary` | Owner | Returns collected total, non-paid total, and overdue count. |
| `PATCH /api/rent/:id/pay` | Owner | Marks a rent record paid and records the date and owner. |
| `POST /api/complaints` | Tenant | Creates a complaint for the signed-in tenant. JSON: `title`, `description`; optional `category` (`plumbing`, `electrical`, `wifi`, `cleaning`, `other`) and `priority` (`low`, `medium`, `high`). Limit: three open complaints per tenant. |
| `GET /api/complaints` | Owner or tenant | Lists complaints. Tenants only see their own; optional query: `status`, `priority`, `search`, `sort`, `page`, `limit`. |
| `GET /api/complaints/:id` | Owner or owning tenant | Gets one complaint. |
| `PATCH /api/complaints/:id/status` | Owner | Changes status to `open`, `in-progress`, or `resolved`. A resolved complaint requires `resolutionNote`. |
| `GET /api/export/tenants.csv` | Owner | Downloads non-deleted tenant records as CSV. |
| `GET /api/logs/error` | Owner | Downloads `logs/error.log`; returns 404 if no log file exists yet. |

Unknown routes return JSON 404. Common outcomes to test: `400` invalid input, `401` missing/invalid/expired token, `403` wrong role or another user's record, and `404` missing record.

## Recommended first API test

Use the Postman collection at `postman/RentEase.postman_collection.json` or another HTTP client. The collection includes request examples; replace placeholder IDs before sending.

1. Start the server with `npm run dev`, then call `GET /api/health`.
2. In another terminal, run `node utils/seedOwner.js` once. Log in with the owner credentials from your local `.env` using `POST /api/auth/login`. Save the returned `data.token`.
3. As owner, create a room with `POST /api/rooms`, then save its returned `_id`.
4. Register a tenant using `POST /api/auth/register`. Save the returned token, but note the returned user `_id` is **not** the tenant record ID.
5. As owner, call `POST /api/tenants` with that registered user's email and the room `_id`. Save the returned tenant record `_id`; matching emails link the account and tenant.
6. As the tenant, call `GET /api/auth/me`, `GET /api/tenants/<tenant-record-id>`, and `GET /api/rent`. Then create a complaint with `POST /api/complaints`.
7. As owner, call `GET /api/complaints`, change that complaint's status with `PATCH /api/complaints/<complaint-id>/status`, create a rent record with `POST /api/rent`, and mark it paid.
8. Try a negative permission check: with the tenant token, call an owner-only route such as `GET /api/rooms`. It should be rejected with `403`.

Use JSON request bodies and `Content-Type: application/json`. Do not share your `.env` or real credentials; `.env.example` lists the variable names and expected setup.

## Main data relationships

- **User** is a login identity with an `owner` or `tenant` role.
- **Tenant** is the property/occupancy record. Its optional `user` reference connects it to a tenant login. It can reference a **Room**.
- **RentPayment** references a Tenant; one tenant/month combination is unique.
- **Complaint** references a Tenant.

The application currently stores its data in MongoDB. ID-proof file bytes are written to the local `uploads/` folder, while the Tenant document stores file metadata/path.

## The three rules

- **Access:** Owners can manage the records. Tenants can read their own tenant, rent, and complaint records, and create complaints.
- **Data:** Register, tenant, rent, complaint, status, and ID-proof requests are validated with hand-written middleware.
- **Limit:** A room cannot exceed active tenant capacity, and a tenant cannot hold more than three open complaints.

## Postman

Import `postman/RentEase.postman_collection.json`. Set `baseUrl`, `ownerToken`, and `tenantToken` variables. The collection includes happy-path and negative authorization/validation/unknown-route checks.
