import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateCrossLayerOutput} from '../src/crossLayerValidation.ts';
const ir={architectureVersion:'1',entities:[{id:'Order',type:'entity',fields:['id']}],endpoints:[],roles:['reviewer'],securityLevel:'standard'};
const artifacts={apiCode:'class Order: pass',dbCode:'CREATE TABLE orders (id INT)',uiCode:'function App() {}',authYaml:'role: reviewer',permissions:[]};
const grant={entity:'Order',read:true,write:false,update:false,delete:false};
test('valid roles and boolean grant rows pass while malformed or invented policy entries fail',()=>{
 const validate=(permissions:unknown)=>validateCrossLayerOutput(ir,{...artifacts,permissions});
 assert.equal(validate([{role:'reviewer',grants:[grant]}]).valid,true);
 assert.equal(validate({reviewer:[grant]}).valid,true);
 for(const [permissions,problem] of [
  [[{role:'reviewer',grants:[{...grant,entity:'User'}]}],/undeclared entity/],
  [[{role:'reviewer',grants:[{...grant,write:'true'}]}],/boolean CRUD/],
  [[{role:'reviewer',grants:[grant,grant]}],/Duplicate grant/],
  [[{role:'reviewer',grants:[]},{role:'reviewer',grants:[]}],/Duplicate permission role/],
  [[{role:'reviewer',grants:[]},{role:'admin',grants:[]}],/undeclared role/],
  [[{role:'reviewer',grants:[null]}],/Invalid grant row/],
 ] as [unknown,RegExp][]) {
  const result=validate(permissions);
  assert.equal(result.valid,false);assert.match(result.errors.join(' '),problem);
 }
});
