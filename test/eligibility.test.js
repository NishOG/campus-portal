const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEligibilityRule } = require('../middleware/eligibilityValidation');

test('validateEligibilityRule rejects float maxBacklogs with ApiError(400)', () => {
  let receivedError = null;
  validateEligibilityRule(
    {
      body: {
        drive: '507f1f77bcf86cd799439011',
        minCgpa: 7.5,
        maxBacklogs: 1.5,
      },
    },
    {},
    (err) => {
      receivedError = err;
    }
  );
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});

test('validateEligibilityRule rejects minCgpa above 10', () => {
  let receivedError = null;
  validateEligibilityRule(
    {
      body: {
        drive: '507f1f77bcf86cd799439011',
        minCgpa: 10.5,
      },
    },
    {},
    (err) => {
      receivedError = err;
    }
  );
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});
