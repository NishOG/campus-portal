const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const fs = require('node:fs/promises');
const path = require('node:path');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-jwt-tests';
process.env.SQLITE_DB_PATH = ':memory:';

const app = require('../app');
const { closeDatabase, getDatabase, initializeDatabase } = require('../config/db');

let server;
let baseUrl;
let studentToken;
let officerToken;
let profileId;
let resumeFilePath;

const request = async (path, { body, token, method = 'GET' } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    body: response.status === 204 ? null : await response.json(),
    response,
  };
};

const login = async (email, password) => {
  const result = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(result.response.status, 200);
  return result.body.data.token;
};

before(async () => {
  await initializeDatabase();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const registration = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Profile Owner',
      email: 'profile-owner@example.edu',
      password: 'student-pass-123',
    },
  });
  assert.equal(registration.response.status, 201);
  studentToken = await login('profile-owner@example.edu', 'student-pass-123');

  const officerPassword = 'officer-password-123';
  const passwordHash = await bcrypt.hash(officerPassword, 4);
  getDatabase()
    .prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'placement_officer')`
    )
    .run('Placement Officer', 'profile-officer@example.edu', passwordHash);
  officerToken = await login('profile-officer@example.edu', officerPassword);
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  closeDatabase();
  if (resumeFilePath) {
    await fs.unlink(resumeFilePath).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
});

test('student creates a validated profile and can read and update their own record', async () => {
  const invalid = await request('/students', {
    method: 'POST',
    token: studentToken,
    body: { branch: 'CSE', cgpa: 10.1, graduationYear: 2027 },
  });
  assert.equal(invalid.response.status, 400);

  const booleanCgpa = await request('/students', {
    method: 'POST',
    token: studentToken,
    body: { branch: 'CSE', cgpa: true, graduationYear: 2027 },
  });
  assert.equal(booleanCgpa.response.status, 400);

  const clientSuppliedUser = await request('/students', {
    method: 'POST',
    token: studentToken,
    body: {
      userId: 99,
      branch: 'CSE',
      cgpa: 8.2,
      graduationYear: 2027,
    },
  });
  assert.equal(clientSuppliedUser.response.status, 400);

  const created = await request('/students', {
    method: 'POST',
    token: studentToken,
    body: {
      branch: 'CSE',
      cgpa: 8.2,
      graduationYear: 2027,
      backlogs: 0,
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.data.profile.email, 'profile-owner@example.edu');
  profileId = created.body.data.profile.id;

  const duplicate = await request('/students', {
    method: 'POST',
    token: studentToken,
    body: {
      branch: 'CSE',
      cgpa: 8.2,
      graduationYear: 2027,
    },
  });
  assert.equal(duplicate.response.status, 409);

  const retrieved = await request(`/students/${profileId}`, { token: studentToken });
  assert.equal(retrieved.response.status, 200);

  const updated = await request(`/students/${profileId}`, {
    method: 'PUT',
    token: studentToken,
    body: {
      branch: 'ECE',
      cgpa: 8.7,
      graduationYear: 2027,
      backlogs: 1,
    },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.data.profile.branch, 'ECE');
  assert.equal(updated.body.data.profile.cgpa, 8.7);
});

test('placement officer list uses a join; students cannot list or read another profile', async () => {
  const forbiddenList = await request('/students', { token: studentToken });
  assert.equal(forbiddenList.response.status, 403);

  const list = await request('/students?branch=ec&minCgpa=8&page=1&limit=5', {
    token: officerToken,
  });
  assert.equal(list.response.status, 200);
  assert.equal(list.body.data.length, 1);
  assert.equal(list.body.data[0].name, 'Profile Owner');
  assert.equal(list.body.pagination.total, 1);

  const otherRegistration = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Another Student',
      email: 'another-student@example.edu',
      password: 'student-pass-123',
    },
  });
  assert.equal(otherRegistration.response.status, 201);
  const otherStudentToken = await login(
    'another-student@example.edu',
    'student-pass-123'
  );
  const forbiddenRead = await request(`/students/${profileId}`, {
    token: otherStudentToken,
  });
  assert.equal(forbiddenRead.response.status, 403);

  const invalidQuery = await request('/students?minCgpa=&sort=role', {
    token: officerToken,
  });
  assert.equal(invalidQuery.response.status, 400);
});

test('resume upload enforces PDF type and size and stores a PDF on disk', async () => {
  const wrongType = await fetch(`${baseUrl}/students/${profileId}/resume`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${studentToken}`,
      'Content-Type': 'text/plain',
    },
    body: 'not a pdf',
  });
  assert.equal(wrongType.status, 415);

  const invalidPdf = await fetch(`${baseUrl}/students/${profileId}/resume`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${studentToken}`,
      'Content-Type': 'application/pdf',
    },
    body: Buffer.from('not a pdf'),
  });
  assert.equal(invalidPdf.status, 400);

  const oversizedPdf = await fetch(`${baseUrl}/students/${profileId}/resume`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${studentToken}`,
      'Content-Type': 'application/pdf',
    },
    body: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  assert.equal(oversizedPdf.status, 413);

  const validPdf = Buffer.from('%PDF-1.4\n% Test resume\n%%EOF\n');
  const uploaded = await fetch(`${baseUrl}/students/${profileId}/resume`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${studentToken}`,
      'Content-Type': 'application/pdf',
    },
    body: validPdf,
  });
  assert.equal(uploaded.status, 201);
  const responseBody = await uploaded.json();
  assert.equal(responseBody.data.size, validPdf.length);

  const saved = getDatabase()
    .prepare('SELECT resume_path FROM student_profiles WHERE id = ?')
    .get(profileId);
  resumeFilePath = path.resolve(__dirname, '..', saved.resume_path);
  assert.deepEqual(await fs.readFile(resumeFilePath), validPdf);
});

test('deleting a student profile deactivates the correct account and preserves the record', async () => {
  const deleted = await request(`/students/${profileId}`, {
    method: 'DELETE',
    token: officerToken,
  });
  assert.equal(deleted.response.status, 204);

  const student = getDatabase()
    .prepare('SELECT is_active FROM users WHERE email = ?')
    .get('profile-owner@example.edu');
  assert.equal(student.is_active, 0);
  const officer = getDatabase()
    .prepare('SELECT is_active FROM users WHERE email = ?')
    .get('profile-officer@example.edu');
  assert.equal(officer.is_active, 1);

  const storedProfile = getDatabase()
    .prepare('SELECT is_active FROM student_profiles WHERE id = ?')
    .get(profileId);
  assert.equal(storedProfile.is_active, 0);

  const missingProfile = await request(`/students/${profileId}`, {
    token: officerToken,
  });
  assert.equal(missingProfile.response.status, 404);
});
