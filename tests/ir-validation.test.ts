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


test('rejects ambiguous duplicate identities in generated designs', () => {
  const result = validateIntermediateRepresentation({
    ...valid,
    entities: [
      {id:'Order', type:'entity', fields:['id', ' id ']},
      {id:' Order ', type:'entity', fields:['total']},
    ],
    endpoints: ['/orders', ' /orders '],
    roles: ['reviewer', ' reviewer '],
  });
  assert.equal(result.valid, false);
  for (const error of [/duplicate field/i, /duplicate entity id/i, /duplicate endpoints/i, /duplicate roles/i]) {
    assert.match(result.errors.join('\n'), error);
  }
});

test('allows different entities to reuse ordinary field names', () => {
  const result = validateIntermediateRepresentation({
    ...valid,
    entities: [...valid.entities, {id:'Invoice', type:'entity', fields:['id', 'total']}],
  });
  assert.equal(result.valid, true);
});
