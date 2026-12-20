import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateIntermediateRepresentation} from '../src/irValidation.ts';

test('non-string IDs with invalid coercion properties return structured errors', () => {
  const result = validateIntermediateRepresentation({
    architectureVersion:'1', entities:[{id:{toString:null,valueOf:null},type:'table',fields:[null]}],
    endpoints:[], roles:[],
  });
  assert.equal(result.valid,false);
  assert.match(result.errors.join(' '),/Entity 0 is missing a valid id/);
  assert.match(result.errors.join(' '),/Entity 0 field 0/);
});
