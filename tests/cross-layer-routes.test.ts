import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
const ir = {architectureVersion:'1',entities:[],endpoints:['GET /users'],roles:[],securityLevel:'standard'};
const build = (apiCode:string) => ({apiCode,dbCode:'CREATE TABLE users (id INT)',authYaml:'roles: []',uiCode:'function App() {}',permissions:[]});
test('a longer path, different verb, or comment is not a matching declared route', () => {
  for (const api of ['@app.get("/users/admin")','@app.post("/users")','FastAPI # "/users"','# @app.get("/users")']) {
    assert.match(validateCrossLayerOutput(ir,build(api)).errors.join(' '),/route missing/);
  }
  assert.equal(validateCrossLayerOutput(ir,build('from fastapi import FastAPI\n@app.get("/users")')).valid,true);
  assert.equal(validateCrossLayerOutput({...ir,endpoints:['/']},build('@router.get("/")')).valid,true);
});
