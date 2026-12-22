const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Company = require('../models/Company');
const JobDrive = require('../models/JobDrive');
const EligibilityRule = require('../models/EligibilityRule');
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const InterviewRound = require('../models/InterviewRound');

test('placement models register references between the core resources', () => {
  assert.equal(Company.schema.path('recruiter').options.ref, 'User');
  assert.equal(JobDrive.schema.path('company').options.ref, 'Company');
  assert.equal(EligibilityRule.schema.path('drive').options.ref, 'JobDrive');
  assert.equal(StudentProfile.schema.path('user').options.ref, 'User');
  assert.equal(Application.schema.path('student').options.ref, 'StudentProfile');
  assert.equal(InterviewRound.schema.path('application').options.ref, 'Application');
});

test('mongoose schemas reject invalid roles and out-of-range CGPA', async () => {
  const invalidUser = new User({
    name: 'Student',
    email: 'student@example.edu',
    password: 'student-pass-123',
    role: 'owner',
  });
  await assert.rejects(invalidUser.validate(), (error) => {
    assert.ok(error.errors.role);
    return true;
  });

  const invalidProfile = new StudentProfile({
    user: new mongoose.Types.ObjectId(),
    branch: 'CSE',
    cgpa: 10.1,
    graduationYear: 2027,
  });
  await assert.rejects(invalidProfile.validate(), (error) => {
    assert.ok(error.errors.cgpa);
    return true;
  });

  const fractionalYear = new StudentProfile({
    user: new mongoose.Types.ObjectId(),
    branch: 'CSE',
    cgpa: 8.2,
    graduationYear: 2027.5,
  });
  await assert.rejects(fractionalYear.validate(), (error) => {
    assert.ok(error.errors.graduationYear);
    return true;
  });
});

test('user save middleware hashes passwords and password matching works', async () => {
  const user = new User({
    name: 'Student',
    email: 'student@example.edu',
    password: 'student-pass-123',
  });

  await User.schema.s.hooks.execPre('save', user, [{}]);
  assert.notEqual(user.password, 'student-pass-123');
  assert.equal(await user.matchPassword('student-pass-123'), true);
  assert.equal(await user.matchPassword('incorrect-password'), false);
});
