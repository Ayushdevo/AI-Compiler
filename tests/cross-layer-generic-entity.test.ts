import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
test('a generic entity declaration does not satisfy each missing concrete entity', () => {
 const ir = {architectureVersion:'1',entities:[{id:'Order',type:'entity',fields:['id']}],endpoints:[],roles:[],securityLevel:'standard'};
 const artifacts = {uiCode:'function App() {}',apiCode:'class Entity: pass',dbCode:'CREATE TABLE Entity (id INT)',authYaml:'roles: []',permissions:[]};
 const result = validateCrossLayerOutput(ir, artifacts);
 assert.match(result.errors.join(' '),/Database table missing for entity Order/);
 assert.match(result.errors.join(' '),/API model missing for entity Order/);
 assert.equal(validateCrossLayerOutput({...ir,entities:[{id:'Entity',type:'entity',fields:['id']}]}, artifacts).valid,true);
 assert.equal(validateCrossLayerOutput(ir,{...artifacts,apiCode:'class Order: pass',dbCode:'CREATE TABLE orders (id INT)'}).valid,true);
});
