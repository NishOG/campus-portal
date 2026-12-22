const test = require('node:test');
const assert = require('node:assert/strict');
const { createShortlistCsvStream } = require('../utils/shortlistCsvStream');
const { validateApplicationCreate } = require('../middleware/applicationValidation');

test('createShortlistCsvStream formats CSV header and rows', async () => {
  const stream = createShortlistCsvStream([
    {
      _id: 'a1',
      drive: 'd1',
      student: 's1',
      status: 'shortlisted',
      appliedAt: '2026-12-22T00:00:00.000Z',
    },
  ]);
  let output = '';
  for await (const chunk of stream) {
    output += chunk;
  }
  assert.ok(output.startsWith('applicationId,driveId,studentId,status,appliedAt\n'));
  assert.ok(output.includes('a1,d1,s1,shortlisted,2026-12-22T00:00:00.000Z'));
});

test('validateApplicationCreate rejects missing student ID', () => {
  let receivedError = null;
  validateApplicationCreate({ body: { drive: '507f1f77bcf86cd799439011' } }, {}, (err) => {
    receivedError = err;
  });
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});
