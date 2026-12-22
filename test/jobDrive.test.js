const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateDriveId,
  validateCreateDrive,
} = require('../middleware/jobDriveValidation');

test('validateDriveId rejects invalid ObjectId with ApiError(400)', () => {
  let receivedError = null;
  validateDriveId({ params: { id: 'bad-id' } }, {}, (err) => {
    receivedError = err;
  });
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});

test('validateCreateDrive rejects negative packageLpa', () => {
  let receivedError = null;
  validateCreateDrive(
    {
      body: {
        company: '507f1f77bcf86cd799439011',
        title: 'Campus Drive 2027',
        roleTitle: 'SDE Intern',
        description: 'Backend role',
        packageLpa: -5,
        deadline: '2027-01-30T00:00:00.000Z',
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
