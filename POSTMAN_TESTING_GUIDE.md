# Campus Placement Portal: Postman Testing Guide

This guide provides a safe, ordered way to exercise the API without changing application code. It separates the currently testable SQLite routes from Mongoose feature routes that are declared in the repository but are not yet connected to a working MongoDB setup.

## 1. Important: Current Testability

The following are supported by the active SQLite startup and controllers and can be tested now:

- `GET /api/health`
- Authentication and authorization routes under `/api/auth`
- Student profile routes under `/api/students`
- Resume PDF validation and local file upload
- JSON parser errors, request validation, 401/403/404/409/413/415 response boundaries

The company, job-drive, eligibility, application, and interview-round controllers use Mongoose models. In the current source:

1. `server.js` initializes SQLite but does not call `connectMongo()`.
2. `config/mongo.js` reads `MONGODB_URL`, while `.env.example` declares `MONGO_URI`.
3. Authentication attaches an SQLite user whose `id` is an integer. The Mongoose models expect MongoDB ObjectId references for users and student profiles.
4. The SQLite schema and Mongoose schemas are separate stores. No data migration or identity mapping connects their identifiers.

Consequently, do not treat successful Mongoose feature tests as available until the project owner completes and verifies the MongoDB connection, startup, and identity/data integration. Do not change the application code as part of this test guide. A request to those routes may fail or time out; record the actual status and response rather than reporting it as a pass.

## 2. Prepare a Safe Local Test Environment

1. Use a disposable local database. The default database path from `.env.example` is `./data/campus-placement.sqlite`. The `data/` directory is ignored by Git.
2. Create a local `.env` from `.env.example`. Do not commit `.env` or paste secret values into screenshots, reports, or Postman exports.
3. Set `JWT_SECRET` to a local value of at least 32 characters. Set `PLACEMENT_OFFICER_PASSWORD` to a local value of at least 12 characters. These are local setup values, not values to share.
4. Set `PORT=5000` or choose an unused local port. The collection URL below assumes port 5000.
5. From the repository root, initialize the placement officer with `npm run seed:officer`. The seeder reports an error if required seed variables are missing or invalid.
6. Start the server with `npm start`. Wait for the message that the API is listening.
7. In Postman, create an environment named `Campus Portal Local` with:

| Variable | Initial Value |
|---|---|
| `baseUrl` | `http://localhost:5000/api` |
| `studentEmail` | leave blank |
| `studentToken` | leave blank |
| `officerEmail` | the local `PLACEMENT_OFFICER_EMAIL` value |
| `officerPassword` | the local `PLACEMENT_OFFICER_PASSWORD` value |
| `officerToken` | leave blank |
| `studentProfileId` | leave blank |

Use the Postman environment's local/current value fields for secrets. Do not export the secret-filled environment.

## 3. Run Existing Automated Tests First

From the project root, run:

```text
npm test
```

The `package.json` script invokes `node --test`. This suite checks application behavior without requiring Postman. A passing test run is not evidence that the MongoDB feature routes are live; `test/mongoModels.test.js` validates Mongoose schemas and hooks without connecting to a MongoDB service.

## 4. Postman Request Setup

For JSON requests:

- Select **Body > raw > JSON**.
- Include `Content-Type: application/json`. Postman usually adds it automatically for JSON mode.
- For protected routes, select **Authorization > Bearer Token** and enter `{{studentToken}}` or `{{officerToken}}`, or add `Authorization: Bearer {{studentToken}}` as a header.

For PDF resume requests:

- Select **Body > binary** and choose a small, non-sensitive PDF file.
- Set `Content-Type: application/pdf`.
- The request body must be a PDF, not JSON or a text description of a PDF.

The application accepts resume bodies up to 5 MB. Do not upload a real student's resume while testing.

## 5. SQLite-Backed Requests: Execute in This Order

### A. Health Check

**Request**

```http
GET {{baseUrl}}/health
```

No authentication is required. Expected status: `200`.

### B. Register a Disposable Student

**Request**

```http
POST {{baseUrl}}/auth/register
Content-Type: application/json
```

**Body**

```json
{
  "name": "Postman Test Student",
  "email": "{{studentEmail}}",
  "password": "LocalStudent@12345",
  "role": "placement_officer"
}
```

Use a unique email address for each new registration. Public registration must assign the `student` role even though this test body asks for `placement_officer`. Expected status: `201`. Confirm `data.user.role` is `student`; the response must not contain `password_hash`.

To populate the `studentEmail` environment variable, use a unique local test address such as `postman-student-20261228@example.edu`. Replace the date or add a suffix for subsequent runs.

### C. Test Invalid Registration

**Request**

```http
POST {{baseUrl}}/auth/register
Content-Type: application/json
```

**Body**

```json
{
  "name": "",
  "email": "not-an-email",
  "password": "short"
}
```

Expected status: `400`. This tests required text, email format, and password length validation.

### D. Test Duplicate Registration

Repeat the valid registration request from step B with the same email. Expected status: `409`.

### E. Log In the Student

**Request**

```http
POST {{baseUrl}}/auth/login
Content-Type: application/json
```

**Body**

```json
{
  "email": "{{studentEmail}}",
  "password": "LocalStudent@12345"
}
```

Expected status: `200`. In the **Tests** tab, save the token:

```javascript
const body = pm.response.json();
pm.test("Login succeeds", function () {
  pm.response.to.have.status(200);
  pm.expect(body.data.token).to.be.a("string");
});
pm.environment.set("studentToken", body.data.token);
```

### F. Test Wrong Password

Send the same login request with an incorrect password. Expected status: `401`.

### G. Test Current User and Missing Token

With the student token:

```http
GET {{baseUrl}}/auth/me
Authorization: Bearer {{studentToken}}
```

Expected status: `200`, with `data.user.role` equal to `student`.

Then remove the Authorization header and repeat. Expected status: `401`.

### H. Log In the Seeded Placement Officer

**Request**

```http
POST {{baseUrl}}/auth/login
Content-Type: application/json
```

**Body**

```json
{
  "email": "{{officerEmail}}",
  "password": "{{officerPassword}}"
}
```

Expected status: `200`. Save the token in the Tests tab:

```javascript
const body = pm.response.json();
pm.test("Placement officer login succeeds", function () {
  pm.response.to.have.status(200);
  pm.expect(body.data.user.role).to.eql("placement_officer");
});
pm.environment.set("officerToken", body.data.token);
```

If login fails, confirm that the seeder was run against the same `SQLITE_DB_PATH` used by the running server.

### I. Test Recruiter Creation Authorization

As the student, send:

```http
POST {{baseUrl}}/auth/recruiters
Authorization: Bearer {{studentToken}}
Content-Type: application/json
```

```json
{
  "name": "Postman Test Recruiter",
  "email": "postman-recruiter-denied@example.edu",
  "password": "LocalRecruiter@12345"
}
```

Expected status: `403`.

Repeat with `Authorization: Bearer {{officerToken}}` and a new unique email address. Expected status: `201`, with role `recruiter`. Do not reuse the same email for repeated creation tests.

### J. Create and Validate a Student Profile

As the student:

```http
POST {{baseUrl}}/students
Authorization: Bearer {{studentToken}}
Content-Type: application/json
```

```json
{
  "branch": "CSE",
  "cgpa": 8.2,
  "graduationYear": 2027,
  "backlogs": 0
}
```

Expected status: `201`. Save `data.profile.id` as the environment variable `studentProfileId`:

```javascript
const body = pm.response.json();
pm.test("Profile is created", function () {
  pm.response.to.have.status(201);
});
pm.environment.set("studentProfileId", body.data.profile.id);
```

Try a second profile creation with the same student token. Expected status: `409`.

Try an invalid body, for example CGPA `10.1`, graduation year `2027.5`, negative backlogs, or an unsupported field such as `userId`. Each should return `400`.

### K. Test Student Profile Read and Ownership

The student can read their own profile:

```http
GET {{baseUrl}}/students/{{studentProfileId}}
Authorization: Bearer {{studentToken}}
```

Expected status: `200`.

Register and log in a second disposable student, then use that student's token with the first student's profile ID. Expected status: `403`.

As a student, try listing all profiles:

```http
GET {{baseUrl}}/students
Authorization: Bearer {{studentToken}}
```

Expected status: `403`.

### L. Test Profile Update

As the profile owner:

```http
PUT {{baseUrl}}/students/{{studentProfileId}}
Authorization: Bearer {{studentToken}}
Content-Type: application/json
```

```json
{
  "branch": "ECE",
  "cgpa": 8.4,
  "graduationYear": 2027,
  "backlogs": 0
}
```

Expected status: `200`. The profile validator expects `branch`, `cgpa`, and `graduationYear`; `backlogs` is optional.

### M. Test Placement-Officer Profile Search

As the placement officer:

```http
GET {{baseUrl}}/students?branch=EC&minCgpa=8&maxCgpa=9&graduationYear=2027&page=1&limit=10&sort=cgpa&order=desc
Authorization: Bearer {{officerToken}}
```

Expected status: `200`. This route is restricted to the placement officer. Valid sort values are `cgpa`, `graduationYear`, and `createdAt`; `limit` must be between 1 and 100.

### N. Test Resume Content-Type, Valid PDF, and Size Limit

For unsupported content type, send a POST to:

```http
POST {{baseUrl}}/students/{{studentProfileId}}/resume
Authorization: Bearer {{studentToken}}
Content-Type: text/plain
```

Use any body. Expected status: `415`.

For a valid PDF:

```http
POST {{baseUrl}}/students/{{studentProfileId}}/resume
Authorization: Bearer {{studentToken}}
Content-Type: application/pdf
```

Select **Body > binary** and choose a test PDF. Expected status: `201`. The controller validates the PDF header and an end-of-file marker, writes it under `uploads/resumes`, and stores its path on the student profile. The upload directory is created when needed. It is not necessary to manually create the folder.

For invalid PDF content, choose **Body > raw**, set `Content-Type: application/pdf`, and send `not a pdf`. Expected status: `400`.

To verify the `413` boundary, create a disposable file larger than 5 MB and submit it as binary with `Content-Type: application/pdf`. The test can be rejected by the parser before PDF-content validation. Do not use a real resume.

### O. Test JSON Parsing and Unknown Route Errors

To test malformed JSON, send a JSON request with a deliberately broken body, for example:

```text
{"name":
```

Expected status: `400`, with message `Invalid JSON request body`.

For the not-found boundary:

```http
GET {{baseUrl}}/route-that-does-not-exist
```

Expected status: `404`.

### P. Optional Destructive Profile Deactivation

Use only a disposable profile. As the placement officer:

```http
DELETE {{baseUrl}}/students/{{studentProfileId}}
Authorization: Bearer {{officerToken}}
```

Expected status: `204` with no response body. The route soft-deactivates both the student profile and its linked account inside a SQLite transaction. After this request, the linked student cannot log in, and the profile is no longer available. Run this last.

### Companies

| Method and URL | Role | Example JSON body |
|---|---|---|
| `GET {{baseUrl}}/companies` | Any authenticated role | No body. Optional query: `?industry=Software` |
| `GET {{baseUrl}}/companies/{{companyId}}` | Any authenticated role | No body |
| `POST {{baseUrl}}/companies` | Placement officer or recruiter | `{"name":"Example Systems","industry":"Software","website":"https://example.test","recruiter":"{{mongoRecruiterId}}"}` |
| `PATCH {{baseUrl}}/companies/{{companyId}}` | Placement officer or recruiter | `{"industry":"Information Technology"}` |
| `DELETE {{baseUrl}}/companies/{{companyId}}` | Placement officer | No body |

Set the `recruiter` field to a real MongoDB `User` ObjectId. The schema requires both recruiter and creator User references; the current SQLite-backed token user is not automatically a MongoDB User document.

### Job Drives

| Method and URL | Role | Example JSON body |
|---|---|---|
| `GET {{baseUrl}}/drives` | Any authenticated role | No body. Optional query: `?status=open&page=1&limit=10` |
| `GET {{baseUrl}}/drives/{{driveId}}` | Any authenticated role | No body |
| `POST {{baseUrl}}/drives` | Placement officer or recruiter | `{"company":"{{companyId}}","title":"Graduate Hiring","roleTitle":"Software Engineer","description":"Entry-level role","packageLpa":8,"deadline":"2027-01-30T00:00:00.000Z","status":"open"}` |
| `PATCH {{baseUrl}}/drives/{{driveId}}` | Placement officer or recruiter | `{"status":"closed"}` |

Allowed drive statuses are `draft`, `open`, and `closed`. The package must be a non-negative JSON number and the deadline must parse as a date.

### Eligibility Rules

| Method and URL | Role | Example JSON body |
|---|---|---|
| `PUT {{baseUrl}}/eligibility` | Placement officer or recruiter | `{"drive":"{{driveId}}","minCgpa":7.5,"maxBacklogs":0,"allowedBranches":["CSE","ECE"]}` |
| `GET {{baseUrl}}/eligibility/drive/{{driveId}}` | Any authenticated role | No body |

CGPA must be between 0 and 10; `maxBacklogs` must be a non-negative integer; `allowedBranches` must be an array.

### Applications

| Method and URL | Role | Example JSON body |
|---|---|---|
| `GET {{baseUrl}}/applications` | Any authenticated role | No body. Optional query: `?drive={{driveId}}&status=applied` |
| `POST {{baseUrl}}/applications` | Any authenticated role | `{"drive":"{{driveId}}","student":"{{studentMongoProfileId}}"}` |
| `PATCH {{baseUrl}}/applications/{{applicationId}}/status` | Placement officer or recruiter | `{"status":"shortlisted"}` |
| `PATCH {{baseUrl}}/applications/{{applicationId}}/withdraw` | Any authenticated role | No body |
| `GET {{baseUrl}}/applications/export/csv` | Placement officer or recruiter | No body. Optional query: `?driveId={{driveId}}` |

Allowed application statuses are `applied`, `shortlisted`, `rejected`, and `withdrawn`. A duplicate drive/student pair is intended to return `409`. The CSV request should return a downloadable `text/csv` attachment named `shortlist.csv`, containing shortlisted records.

### Interview Rounds

| Method and URL | Role | Example JSON body |
|---|---|---|
| `GET {{baseUrl}}/rounds` | Any authenticated role | No body. Optional query: `?application={{applicationId}}` |
| `POST {{baseUrl}}/rounds` | Placement officer or recruiter | `{"application":"{{applicationId}}","roundNumber":1,"roundName":"Technical Interview","scheduledAt":"2027-02-05T10:00:00.000Z","status":"scheduled","feedback":"Initial schedule"}` |
| `PATCH {{baseUrl}}/rounds/{{roundId}}/status` | Placement officer or recruiter | `{"status":"passed","feedback":"Meets the technical criteria"}` |

Allowed round statuses are `scheduled`, `passed`, `failed`, and `cancelled`. The round number must be a positive integer. An application can have only one round for a given round number.

## 7. Expected Failure Checks for Mongoose Validators

After feature route connectivity is available, repeat requests with invalid values to verify `400` responses:

- Company: malformed company ObjectId, missing `name`, missing `industry`, empty PATCH body, or an unsupported PATCH field.
- Drive: malformed company ObjectId, negative `packageLpa`, invalid deadline, or a status outside `draft`, `open`, and `closed`.
- Eligibility: `minCgpa` below 0 or above 10, fractional `maxBacklogs`, malformed drive ObjectId, or a non-array `allowedBranches`.
- Application: malformed drive/student ObjectId or an unsupported status.
- Interview: malformed application ObjectId, `roundNumber` equal to 0 or a fraction, missing `roundName`, invalid date, or unsupported status.

For authorization tests, use a student token against a route restricted to placement officers or recruiters and expect `403`. For unauthenticated tests, remove the Bearer token and expect `401`. A valid ObjectId that does not identify a record should generally exercise the controller's `404` path.

## 8. Error Handling Boundary Checklist

| Test | How to produce it | Expected status |
|---|---|---:|
| Invalid input | Invalid registration, CGPA, unsupported profile field, or feature validator value | 400 |
| Missing authentication | Call `/api/auth/me` with no Bearer token | 401 |
| Invalid credentials | Student login with incorrect password | 401 |
| Forbidden role | Student attempts `/api/auth/recruiters` or officer-only student list | 403 |
| Missing resource | Request a validly formatted but nonexistent resource ID | 404 |
| Duplicate record | Register an already registered email or create a second student profile | 409 |
| Oversized request | Send a resume body larger than 5 MB | 413 |
| Unsupported resume type | Resume request uses `text/plain` | 415 |
| Unhandled server error | Do not deliberately inject failures in a shared or production system | 500 |

A 500 response is a server-side failure, not a successful Postman test. If it occurs, record method, URL, time, response body, and server console output. The middleware writes 500-level stack information to `logs/error.log`. Do not publish that log if it contains personal information or secrets.

