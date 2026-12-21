import { test } from "node:test";
import assert from "node:assert/strict";
import { eligible } from "./predictions.ts";
import type { Match } from "./matches";

const now = Date.parse("2026-12-20T12:00:00Z");
const a = { id: 21, name: "Team A" }, b = { id: 22, name: "Team B" };
const fixture = { id: 90, status: "upcoming", league: "LEC", beginAt: new Date(now+10000).toISOString(),
  opponents: [a,b] } as Match;

test("eligible returns only public fixture information and handles scheduled fallback", () => {
  const expected = { match:90, a:21, b:22, home:a.name, away:b.name, kickoff:now+10000, league:"LEC", images:[null,null] };
  assert.deepEqual(eligible(fixture,now),expected);
  assert.deepEqual(eligible({...fixture, beginAt:"", scheduledAt:fixture.beginAt},now),expected);
});
test("picks close exactly at kickoff, even when scheduled start is later",()=>{
  assert.equal(eligible({...fixture,scheduledAt:new Date(now+20000).toISOString()},now+10000),null);
  for(const status of ["running","finished"] as const) assert.equal(eligible({...fixture,status},now),null);
  for(const beginAt of ["","unknown",new Date(now-1).toISOString()]) assert.equal(eligible({...fixture,beginAt},now),null);
});
test("incomplete or ambiguous team pairs are excluded",()=>{
  for (const opponents of [[a],[b,b],[a,b,b],[a,{...b,name:"tbD"}],[a,{...b,id:0}],[a,{...b,id:3.5}],[a,{...b,name:""}]]) {
    assert.equal(eligible({...fixture,opponents},now),null);
  }
});
test("match and team IDs must be positive safe integers, team names cannot be placeholders",()=>{
  for (const id of [-1,0,1.2,Number.MAX_SAFE_INTEGER+1]){
    assert.equal(eligible({...fixture,id},now),null);
    assert.equal(eligible({...fixture,opponents:[a,{...b,id}]},now),null);
  }
  for(const name of [" ", " TBD "]) assert.equal(eligible({...fixture,opponents:[a,{...b,name}]},now),null);
});
