const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateCompanyId,
  validateCreateCompany,
  validateUpdateCompany,
} = require('../middleware/companyValidation');

test('validateCompanyId rejects invalid ObjectId with ApiError(400)', () => {
  let receivedError = null;
  validateCompanyId({ params: { id: 'not-an-id' } }, {}, (err) => {
    receivedError = err;
  });
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});

test('validateCreateCompany rejects missing name with ApiError(400)', () => {
  let receivedError = null;
  validateCreateCompany({ body: { industry: 'Software' } }, {}, (err) => {
    receivedError = err;
  });
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});

test('validateCreateCompany passes valid payload', () => {
  let receivedError = 'unset';
  validateCreateCompany(
    { body: { name: 'Acme Corp', industry: 'Software', website: 'https://acme.example' } },
    {},
    (err) => {
      receivedError = err;
    }
  );
  assert.equal(receivedError, undefined);
});

test('validateUpdateCompany rejects empty body with ApiError(400)', () => {
  let receivedError = null;
  validateUpdateCompany({ body: {} }, {}, (err) => {
    receivedError = err;
  });
  assert.ok(receivedError);
  assert.equal(receivedError.statusCode, 400);
});
