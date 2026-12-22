import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput, type GeneratedArtifacts} from '../src/crossLayerValidation.ts';
const ir = {architectureVersion:'1',entities:[],endpoints:[],roles:[],securityLevel:'standard'};
const artifacts = {apiCode:'FastAPI',dbCode:'CREATE TABLE items(id INT)',authYaml:'roles: []',
  uiCode:'function App() {}',permissions:[]};
test('wrong generated artifact types become validation errors', () => {
  for (const [field, label] of [['apiCode','API'],['dbCode','Database'],['uiCode','UI'],['authYaml','Auth policy']]) {
    for (const value of [null, {}, 42, [], false]) {
      const result = validateCrossLayerOutput(ir,{...artifacts,[field]:value} as GeneratedArtifacts);
      assert.equal(result.valid,false);
      assert.ok(result.errors.includes(label + ' artifact must be text'));
    }
  }
  assert.equal(validateCrossLayerOutput(ir,null as unknown as GeneratedArtifacts).valid,false);
  assert.equal(validateCrossLayerOutput(ir,artifacts).valid,true);
});
