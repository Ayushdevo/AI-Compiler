import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
const ir = {architectureVersion:'1',entities:[],endpoints:['GET /users'],roles:[],securityLevel:'standard'};
const build = (apiCode:string) => ({apiCode,dbCode:'CREATE TABLE users (id INT)',authYaml:'roles: []',uiCode:'function App() {}',permissions:[]});
test('computed and adjacent string routes do not satisfy a literal path declaration', () => {
  for (const route of ['@app.get("/users" + suffix)', '@app.get("/users" "/admin")', '@app.get("/users".format())']) {
    assert.match(validateCrossLayerOutput(ir,build(route)).errors.join(' '), /route missing/);
  }
  for (const route of ['@app.get("/users")', '@router.get( "/users", response_model=User )', '@app.get("/users"\n)']) {
    assert.equal(validateCrossLayerOutput(ir,build(route)).valid,true);
  }
});
