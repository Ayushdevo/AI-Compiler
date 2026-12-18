import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateIntermediateRepresentation } from '../src/irValidation';

const valid = {
  architectureVersion: '1',
  entities: [{ id: 'Order', type: 'entity', fields: ['id', 'total'] }],
  endpoints: ['/orders'], roles: ['reviewer'], securityLevel: 'standard',
};

test('accepts a well-formed generated design', () => {
  assert.deepEqual(validateIntermediateRepresentation(valid), { valid: true, errors: [], warnings: [] });
});

test('rejects malformed model fields at the IR boundary', () => {
  const bad = {
    ...valid,
    architectureVersion: {},
    entities: [{ id: ' ', type: 42, fields: [null, ' ', 'total'] }],
    endpoints: [null, ' '],
    roles: [0, 'reviewer'],
  };
  const result = validateIntermediateRepresentation(bad);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /architectureVersion/);
  assert.match(result.errors.join('\n'), /valid id/);
  assert.match(result.errors.join('\n'), /valid type/);
  assert.match(result.errors.join('\n'), /field 0/);
  assert.match(result.errors.join('\n'), /field 1/);
  assert.match(result.errors.join('\n'), /endpoints\[0\]/);
  assert.match(result.errors.join('\n'), /roles\[0\]/);
});

test('does not mistake an array for an IR object', () => {
  assert.equal(validateIntermediateRepresentation([]).valid, false);
});

test('rejects duplicate entity ids, conflicting field declarations and repeated API or role entries', () => {
  const result = validateIntermediateRepresentation({
    ...valid,
    entities: [
      { id: 'Order', type: 'entity', fields: ['id: string', 'id: number'] },
      { id: ' Order ', type: 'entity', fields: ['total'] },
    ],
    endpoints: ['GET /orders', 'GET /orders '],
    roles: ['reviewer', ' reviewer'],
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /Duplicate entity id: Order/);
  assert.match(result.errors.join('\n'), /Duplicate field id/);
  assert.match(result.errors.join('\n'), /Duplicate endpoints entry/);
  assert.match(result.errors.join('\n'), /Duplicate roles entry/);
});

test('permits fields shared by different entities and different methods on the same path', () => {
  assert.equal(validateIntermediateRepresentation({
    ...valid,
    entities: [
      { id: 'Order', type: 'entity', fields: ['id: string'] },
      { id: 'User', type: 'entity', fields: ['id: string'] },
    ],
    endpoints: ['GET /orders', 'POST /orders'],
  }).valid, true);
});
