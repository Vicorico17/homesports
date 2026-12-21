import assert from "node:assert/strict";
import test from "node:test";
import { teamForm } from "./team-form.ts";
test("form requires a dated, decided series and uses team IDs",()=>{
  const row = {id:1,time:"2026-03-04",scores:[{id:2,score:0},{id:1,score:2}]};
  const data = teamForm([row,row,{...row,id:2,time:""},{...row,id:3,scores:[{id:1,score:0},{id:2,score:0}]},{...row,id:4,time:"2026-04-04"}],1);
  assert.deepEqual(data.map(x=>x.id),[4,1]);
  assert.equal(data[0].us,2);
  assert.deepEqual(teamForm([row],3),[]);
});
