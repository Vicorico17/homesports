import test from "node:test";
import assert from "node:assert/strict";
import { scheduleMonths, spotlight, recentResults } from "./dashboard.ts";
import type { Match } from "./matches";
function fixture(id:number,status:Match["status"],beginAt:string,importance=1){
  return {id,status,beginAt,importance,opponents:[{name:"A"},{name:"B"}]} as Match;
}
const jan = fixture(1,"upcoming","2027-01-15T16:00:00Z");
const feb = fixture(2,"upcoming","2027-02-01T10:00:00Z",5);
const dec = fixture(3,"finished","2026-12-01T10:00:00Z");
test("calendar skips completed fixtures and unknown dates across years",()=>{
  assert.deepEqual(scheduleMonths([feb,jan,jan,dec,{...jan,beginAt:""}],false),[2027*12,2027*12+1]);
});
test("spotlight prefers live then earliest confirmed matchup",()=>{
  assert.equal(spotlight([feb,dec,jan]),jan);
  const live=fixture(4,"running","",2);
  assert.equal(spotlight([jan,live]),live);
  assert.equal(spotlight([dec,{...jan,opponents:[]}]),undefined);
});
test("recent results exclude future fixtures and sort newest first",()=>{
  const old=fixture(5,"finished","2026-11-12");
  assert.deepEqual(recentResults([old,jan,dec]),[dec,old]);
});

test("results use the scheduled date if actual time is absent and skip unnamed fixtures",()=>{
  const scheduled = {...dec,beginAt:"",scheduledAt:"2026-12-15"};
  assert.deepEqual(recentResults([dec,scheduled,{...jan,status:"finished",opponents:[]}]),[scheduled,dec]);
});
