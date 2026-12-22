import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
const ir = {architectureVersion:'1',entities:[{id:'Order',type:'entity',fields:['  transaction_id: integer']}],
  endpoints:[],roles:[],securityLevel:'standard'};
const artifacts = {apiCode:'from fastapi import FastAPI\nclass Order: pass',
  dbCode:'CREATE TABLE Order (id INT)', authYaml:'roles: []',uiCode:'function App() {}',permissions:[]};

test('leading whitespace and type annotations do not hide absent fields', () => {
  assert.match(validateCrossLayerOutput(ir,artifacts).errors.join(' '),/Field transaction_id.*absent/);
  assert.equal(validateCrossLayerOutput(ir,{...artifacts,dbCode:'CREATE TABLE Order (transaction_id INT)'}).valid,true);
});
