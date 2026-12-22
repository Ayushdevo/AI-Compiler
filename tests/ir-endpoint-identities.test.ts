import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateIntermediateRepresentation} from '../src/irValidation.ts';
const ir = {architectureVersion:'1',entities:[],roles:[],securityLevel:'standard'};

test('invalid paths and unsupported endpoint methods fail before emission', () => {
  for (const endpoint of ['users','FETCH /users','GET https://host/users','/users?admin=true','/users#top']) {
    assert.match(validateIntermediateRepresentation({...ir,endpoints:[endpoint]}).errors.join(' '), /literal path/);
  }
});
test('method identity ignores case and spacing but not HTTP method or path case', () => {
  assert.match(validateIntermediateRepresentation({...ir,endpoints:['GET /users','get   /users']}).errors.join(' '),/Duplicate endpoints/);
  assert.equal(validateIntermediateRepresentation({...ir,endpoints:['GET /users','POST /users','/users/{id}','/Users','/']}).valid,true);
});
