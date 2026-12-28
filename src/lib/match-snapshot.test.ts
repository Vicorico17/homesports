import test from "node:test";
import assert from "node:assert/strict";
import { matchSnapshot } from "./match-snapshot.ts";

test("GRID match requires a unique fixture, matching game, time and teams", async t=>{
  const previous=process.env.GRID_API_KEY;
  process.env.GRID_API_KEY="test";
  t.after(()=>{if(previous===undefined) delete process.env.GRID_API_KEY; else process.env.GRID_API_KEY=previous});
  const scheduled="2026-10-10T12:00:00Z";
  const teams=[{id:"1",name:"Alpha"},{id:"2",name:"Beta"}];
  const node={id:"55",startTimeScheduled:scheduled,tournament:{name:"Cup"},teams:teams.map(baseInfo=>({baseInfo}))};
  const edges=[{node}];
  const seriesState={id:"55",title:{nameShortened:"LoL"},teams:structuredClone(teams)};
  t.mock.method(globalThis,"fetch",async (url:string)=>Response.json({data:url.includes("central-data")?{allSeries:{edges,pageInfo:{hasNextPage:false}}}:{seriesState}}));
  const read=()=>matchSnapshot("lol",["Beta","Alpha"],scheduled);
  assert.equal((await read())?.id,"55");
  assert.equal(await matchSnapshot("valorant",["Beta","Alpha"],scheduled),null);
  assert.equal(await matchSnapshot("lol",["Beta","Alpha"],"2026-10-10T13:00:00Z"),null);
  edges.push({node});
  assert.equal(await read(),null);
  edges.pop();
  seriesState.teams[0].name="Other";
  assert.equal(await read(),null);
});
