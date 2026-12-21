import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateIntermediateRepresentation} from '../src/irValidation.ts';

test('typed fields cannot duplicate identity or use a missing identifier', () => {
  const ir = {architectureVersion:'1',entities:[{id:'Order',type:'entity',fields:['id: int','id: string',': text']}],
    endpoints:[],roles:[],securityLevel:'standard'};
  const result = validateIntermediateRepresentation(ir);
  assert.equal(result.valid,false);
  assert.match(result.errors.join(' '),/duplicate field: id/);
  assert.match(result.errors.join(' '),/invalid identifier/);
  assert.equal(validateIntermediateRepresentation({...ir,entities:[{id:'Order',type:'entity',fields:['id: int','total: number']}]}).valid,true);
});
