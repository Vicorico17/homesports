import { test } from "node:test";
import assert from "node:assert/strict";
import type { FormMatch } from "./match-preview.ts";
import { priorMeetings } from "./prior-meetings.ts";
const row: FormMatch = {
  id: 33, status: "finished", name: "B vs A", number_of_games: 3, videogame: {slug:"lol"},
  end_at:"2026-03-01T10:00:00Z", opponents:[{opponent:{id:2}},{opponent:{id:1}}],
  results:[{team_id:2,score:1},{team_id:1,score:2}]
};
const before = Date.parse("2026-03-10T00:00:00Z");
const get = (rows: FormMatch[]) => priorMeetings(rows,[1,2],"lol",before,44);
test("meetings deduplicate histories and restore the current team order",()=>{
  assert.deepEqual(get([row,row]).map(r=>[r.left,r.right]),[[2,1]]);
});
test("meetings exclude current, future, unrelated, incomplete or disputed scores",()=>{
  assert.deepEqual(get([row,{...row,results:[{team_id:2,score:2},{team_id:1,score:1}]},
    {...row,id:44},{...row,id:45,end_at:"2026-04-01"},{...row,id:46,videogame:{slug:"valorant"}},
    {...row,id:47,results:[]},{...row,id:48,opponents:[{opponent:{id:3}},{opponent:{id:2}}]}]),[]);
});
test("only the latest five verified meetings are shown",()=>{
  assert.deepEqual(get(Array.from({length:7},(_,i)=>({...row,id:10+i,end_at:"2026-03-0"+(i+1)}))).map(r=>r.id),[16,15,14,13,12]);
  assert.deepEqual(priorMeetings([row],[1,2],"lol",NaN,44),[]);
});
