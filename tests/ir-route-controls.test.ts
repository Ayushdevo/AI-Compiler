import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseEndpoint,validateIntermediateRepresentation} from '../src/irValidation.ts';
test('reject control characters embedded in route literals', () => {
 for (const ch of [String.fromCharCode(0),String.fromCharCode(31),String.fromCharCode(127),String.fromCharCode(133)]) {
  const endpoint = 'GET /api' + ch + '/orders';
  assert.equal(parseEndpoint(endpoint),null);
  assert.equal(validateIntermediateRepresentation({architectureVersion:'1',entities:[],roles:[],endpoints:[endpoint]}).valid,false);
 }
 assert.deepEqual(parseEndpoint('GET /api/orders/{id}'),{method:'GET',path:'/api/orders/{id}'});
});
