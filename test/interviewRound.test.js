const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRoundCreate } = require('../middleware/interviewRoundValidation');

test('validateRoundCreate rejects zero roundNumber with ApiError(400)', () => {
  let receivedError = null;
  validateRoundCreate(
    {
      body: {
        application: '507f1f77bcf86cd799439011',
        roundNumber: 0,
        roundName: 'Technical Round 1',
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

test('validateRoundCreate rejects missing roundName', () => {
  let receivedError = null;
  validateRoundCreate(
    {
      body: {
        application: '507f1f77bcf86cd799439011',
        roundNumber: 1,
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
