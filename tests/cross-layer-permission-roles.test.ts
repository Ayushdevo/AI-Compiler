import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
const ir = {architectureVersion:'1',entities:[],endpoints:[],roles:['reviewer'],securityLevel:'standard'};
const artifacts = {apiCode:'class reviewer: pass',dbCode:'CREATE TABLE reviewer(id INT)',authYaml:'role: reviewer',
  uiCode:'function App() {}',permissions:[]};
test('a role mentioned in generated text is not sufficient evidence of a permission matrix', () => {
  for (const permissions of [[],[{role:'reviewer',grants:null}],{reviewer:'all'},[{role:'reviewers',grants:[]}]]) {
    assert.match(validateCrossLayerOutput(ir,{...artifacts,permissions}).errors.join(' '),/missing declared role/);
  }
  assert.equal(validateCrossLayerOutput(ir,{...artifacts,permissions:[{role:'reviewer',grants:[]}]}).valid,true);
  assert.equal(validateCrossLayerOutput(ir,{...artifacts,permissions:{reviewer:[]}}).valid,true);
});
