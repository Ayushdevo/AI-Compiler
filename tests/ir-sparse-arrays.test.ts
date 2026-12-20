import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateIntermediateRepresentation } from '../src/irValidation.ts';

const valid = {architectureVersion:'1', entities:[{id:'users', type:'table', fields:['id']}],
  endpoints:['GET /users'], roles:['admin'], securityLevel:'standard'};

test('sparse entities, fields, endpoints and roles cannot pass structural validation', () => {
  for (const candidate of [
    {...valid, entities: Array(1)},
    {...valid, entities: [{...valid.entities[0], fields: Array(1)}]},
    {...valid, endpoints: Array(1)},
    {...valid, roles: Array(1)},
  ]) assert.equal(validateIntermediateRepresentation(candidate).valid, false);
  assert.equal(validateIntermediateRepresentation(valid).valid, true);
});
