# Campus Placement Portal

Backend project for Section 307, Learning Group 1. The portal manages company
recruitment drives, student applications, eligibility, and interview rounds.

## Team and ownership

The assignment requires each member to own at least one resource end to end and
commit their work using their own Git account. Confirm the resource owners with
the team before final submission.

| Member | Ownership |
|---|---|
| Nishant Thakur | Student Profiles end to end; authentication, authorization, and Phase 2 Mongoose schemas/models |
| Tilak Raj | To be assigned |
| Sree Charani | To be assigned |
| Manoj Kumar | To be assigned |
| Niharika | To be assigned |
| Adithya Prasoon | To be assigned |

Core resources to distribute: companies, job drives, eligibility rules, student
profiles, applications, and interview rounds. The final README must name an owner
for every endpoint.

## Stack and runtime

- Node.js 20.19 or newer
- Express
- SQLite for Phase 1
- MongoDB and Mongoose for Phase 2
- bcryptjs and JSON Web Tokens

## Setup

1. Install Node.js 20.19 or newer and run `npm install`.
2. If `.env` does not exist, copy `.env.example` to `.env`
   (`Copy-Item .env.example .env` in PowerShell). If it already exists, merge in
   the missing variables; do not overwrite existing credentials.
3. Set `JWT_SECRET` to a random value of at least 32 characters.
4. Set `PLACEMENT_OFFICER_NAME`, `PLACEMENT_OFFICER_EMAIL`, and a private
   `PLACEMENT_OFFICER_PASSWORD` of at least 12 characters.
5. Create the initial placement-officer account with `npm run seed:officer`.
6. Start the server with `npm run dev`. The SQLite database is created at
   `data/campus-placement.sqlite` by default.

The database path can be changed with `SQLITE_DB_PATH`. Do not commit `.env`,
database files, passwords, or JWT secrets.
`MONGO_URI` is used when the API is switched to MongoDB in Phase 2.

## Phase 1: SQLite (`v1-sqlite`)

Phase 1 covers Modules 1–7. The schema in `database/schema.sql` defines users,
companies, job drives, eligibility rules, student profiles, applications, and
interview rounds, with primary/foreign keys, unique constraints, checks, and
indexes. SQLite access must use prepared statements with bound parameters.

The shared Express foundation, SQLite schema, and authentication endpoints are
implemented. Resource endpoints will be integrated with the members who own
those resources.
Each core resource needs full CRUD, write validation, documented status codes, and
consistent `{ success, message, data }` JSON responses. At least two endpoints
must use SQL `JOIN`s.

### Authentication endpoints currently implemented

All paths start with `/api`.

| Method and path | Access | Behavior |
|---|---|---|
| `GET /health` | Public | Liveness check |
| `POST /auth/register` | Public | Creates a student account; role is assigned by the server |
| `POST /auth/login` | Public | Checks bcrypt password and issues an expiring JWT |
| `GET /auth/me` | Bearer token | Returns the current account |
| `POST /auth/recruiters` | Placement officer | Creates a recruiter account |
| `POST /students` | Student | Creates the signed-in student's profile |
| `GET /students` | Placement officer | Lists active profiles with branch/CGPA/year filters and pagination (SQL JOIN) |
| `GET /students/:id` | Placement officer or owning student | Retrieves one profile |
| `PUT /students/:id` | Placement officer or owning student | Updates profile fields |
| `POST /students/:id/resume` | Placement officer or owning student | Stores a PDF résumé up to 5 MB |
| `DELETE /students/:id` | Placement officer or owning student | Deactivates the profile and account without deleting application history |

Student registration accepts `name`, `email`, and `password`; it does not accept
a role. After logging in, a student creates their profile with `branch`, `cgpa`,
`graduationYear`, and optional `backlogs`. Create the first placement officer
using the seed command; a placement officer can create recruiter accounts through
the protected endpoint.

The JWT middleware reloads the active user from SQLite on each protected request,
so role changes and deactivated accounts take effect immediately. Roles are
`placement_officer`, `recruiter`, and `student`.

## Phase 2: MongoDB (`v2-mongodb`)

Phase 2 moves the main resources to MongoDB using Mongoose schemas and validation.
It must preserve the Phase 1 API behavior, use references where appropriate, and
demonstrate `populate` on a relationship. The protected `GET /drives` query must
support company/role search, minimum CGPA, branch, package range, sorting by
package or deadline, and pagination.

## LG-1 domain requirements

- **Roles:** placement officer, recruiter, student.
- **Resources:** companies, job drives, eligibility rules, student profiles,
  applications, interview rounds.
- **Resume handling:** accept résumé PDF uploads, enforce a size limit, and save
  files up to 5 MB to disk using the `fs/promises` API.
- **Shortlist export:** stream a drive's shortlisted students as CSV through a
  `Readable`, `Transform`, and `Writable` joined with `pipeline`; handle stream
  failures and do not load the complete export into memory.
- **Drive search:** `GET /drives` supports company or role search, minimum CGPA,
  branch, package range, sorting by package or deadline, and pagination.

## Evaluation and milestones

The rubric awards 80 group marks and 20 individual marks:

| Group criterion | Marks |
|---|---:|
| Express structure and SQLite | 12 |
| REST design and write validation | 12 |
| Authentication | 10 |
| RBAC, middleware, errors, file handling | 14 |
| Streams and transformation | 8 |
| MongoDB schemas and models | 8 |
| MongoDB query API | 10 |
| Tests and documentation | 6 |

Individual marks are for a 5–7 minute viva (12) and evidence of owned resources
and commits in both phases (8). Each member must be able to explain their own
resource and modify a validation rule or query during the viva.

| Week | Milestone |
|---|---|
| 1 | Repository, resource owners, and SQLite schema |
| 3 | SQLite CRUD, two JOIN endpoints, validation, status codes |
| 5 | Auth, role checks, error logging, file and stream tasks; tag `v1-sqlite` |
| 7 | MongoDB port and protected query API |
| 8 | Postman success/failure coverage, README, demo, viva; tag `v2-mongodb` |

Both tags are evaluated. Do not create a tag until the corresponding phase is
complete and committed by the team. No work has been committed or tagged by this
assistant.

## Final submission checklist

- Both `v1-sqlite` and `v2-mongodb` tags in the repository.
- `.env.example`, setup steps, endpoint table, and named endpoint owners.
- Postman collection with success and failure cases for every endpoint.
- Sample input files for the file/stream tasks.
- A short resource-ownership note and each member's own Git commit history.
