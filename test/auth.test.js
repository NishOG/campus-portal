const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-jwt-tests';
process.env.SQLITE_DB_PATH = ':memory:';

const app = require('../app');
const { closeDatabase, getDatabase, initializeDatabase } = require('../config/db');

let server;
let baseUrl;

before(async () => {
  await initializeDatabase();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  closeDatabase();
});

const request = async (path, { body, token, method = 'GET' } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { body: await response.json(), response };
};

test('student registration ignores requested roles and stores a hash', async () => {
  const { body, response } = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Student One',
      email: 'STUDENT@example.edu',
      password: 'student-pass-123',
      role: 'placement_officer',
    },
  });

  assert.equal(response.status, 201);
  assert.equal(body.data.user.role, 'student');
  assert.equal(body.data.user.email, 'student@example.edu');
  assert.equal(Object.hasOwn(body.data.user, 'password_hash'), false);

  const storedUser = getDatabase()
    .prepare('SELECT password_hash FROM users WHERE email = ?')
    .get('student@example.edu');
  assert.notEqual(storedUser.password_hash, 'student-pass-123');
  assert.equal(
    getDatabase()
      .prepare('SELECT COUNT(*) AS count FROM student_profiles WHERE user_id = ?')
      .get(body.data.user.id).count,
    0
  );
});

test('registration validates input and rejects duplicate email', async () => {
  const missingBody = await request('/auth/register', { method: 'POST' });
  assert.equal(missingBody.response.status, 400);

  const invalid = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Bad Student',
      email: 'not-an-email',
      password: 'password-123',
    },
  });
  assert.equal(invalid.response.status, 400);

  const duplicate = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Student One',
      email: 'student@example.edu',
      password: 'student-pass-123',
    },
  });
  assert.equal(duplicate.response.status, 409);
});

test('concurrent registration for one email returns a conflict instead of a server error', async () => {
  const body = {
    name: 'Concurrent Student',
    email: 'concurrent@example.edu',
    password: 'student-pass-123',
  };
  const results = await Promise.all([
    request('/auth/register', { method: 'POST', body }),
    request('/auth/register', { method: 'POST', body }),
  ]);
  assert.deepEqual(
    results.map(({ response }) => response.status).sort(),
    [201, 409]
  );
  const conflict = results.find(({ response }) => response.status === 409);
  assert.equal(conflict.body.success, false);
  assert.equal(conflict.body.message, 'An account with this email already exists');
  assert.deepEqual(conflict.body.data, {});
});

test('login issues a JWT, which protect verifies and reloads the account', async () => {
  const invalidLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'student@example.edu', password: 'wrong-password' },
  });
  assert.equal(invalidLogin.response.status, 401);

  const login = await request('/auth/login', {
    method: 'POST',
    body: { email: 'student@example.edu', password: 'student-pass-123' },
  });
  assert.equal(login.response.status, 200);
  assert.ok(login.body.data.token);

  const currentUser = await request('/auth/me', { token: login.body.data.token });
  assert.equal(currentUser.response.status, 200);
  assert.equal(currentUser.body.data.user.role, 'student');

  const unauthenticated = await request('/auth/me');
  assert.equal(unauthenticated.response.status, 401);
});

test('only placement officers can create recruiter accounts', async () => {
  const db = getDatabase();
  const bcrypt = require('bcryptjs');
  const passwordHash = await bcrypt.hash('officer-password-123', 4);
  db.prepare(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, 'placement_officer')`
  ).run('Officer', 'officer@example.edu', passwordHash);

  const officerLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'officer@example.edu', password: 'officer-password-123' },
  });
  assert.equal(officerLogin.response.status, 200);

  const studentLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'student@example.edu', password: 'student-pass-123' },
  });
  const forbidden = await request('/auth/recruiters', {
    method: 'POST',
    token: studentLogin.body.data.token,
    body: {
      name: 'Recruiter',
      email: 'recruiter@example.com',
      password: 'recruiter-password-123',
    },
  });
  assert.equal(forbidden.response.status, 403);

  const created = await request('/auth/recruiters', {
    method: 'POST',
    token: officerLogin.body.data.token,
    body: {
      name: 'Recruiter',
      email: 'recruiter@example.com',
      password: 'recruiter-password-123',
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.data.user.role, 'recruiter');
});
