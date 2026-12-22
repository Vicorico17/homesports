import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { PredictionBoard } from "./prediction-board.mjs";

const hour = 3600000;
const start = Date.parse("2026-12-20T12:00:00Z");
const alice = "a".repeat(64), bob = "b".repeat(64);
const fixture = {match:101,a:12,b:13,home:"Home",away:"Away",kickoff:start+hour};
const result = {id:101,status:"finished",begin_at:new Date(fixture.kickoff).toISOString(),winner_id:12,
  opponents:[{opponent:{id:13}},{opponent:{id:12}}]};

function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(()=>db.close());
  let now = start;
  t.mock.method(Date,"now",()=>now);
  const alarms = [];
  let pending = null;
  const storage = {
    sql:{exec:(statement,...args)=>db.prepare(statement).all(...args)},
    getAlarm:async ()=>pending,
    setAlarm:async when=>{pending=when;alarms.push(when);}
  };
  const board = new PredictionBoard({storage},{PANDASCORE_API_KEY:"test-only"});
  const call = async payload=>{
    const response = await board.fetch(new Request("https://board.internal/",{method:"POST",body:JSON.stringify(payload)}));
    return {status:response.status,...await response.json()};
  };
  const read = player=>call({action:"read",player});
  const pick = (player,team,f=fixture)=>call({action:"pick",player,team,fixture:f});
  const provider = t.mock.method(globalThis,"fetch",async()=>Response.json(result));
  async function fire(time) {
    assert.ok(pending !== null && pending <= time,"alarm is due");
    now=time;
    pending=null;
    await board.alarm();
  }
  return {board,call,read,pick,alarms,provider,fire,at:time=>{now=time;}};
}

test("earlier starts advance the alarm and later picks never postpone it",async t=>{
  const {pick,alarms,at,provider}=setup(t);
  await pick(alice,12);
  await pick(bob,13,{...fixture,kickoff:start+hour/2});
  const due=start+1.5*hour;
  at(due-50);
  await pick(alice,12,{...fixture,match:102,kickoff:due+hour});
  assert.deepEqual(alarms,[start+2*hour,due]);
  assert.equal(provider.mock.callCount(),0);
});

test("each alarm checks up to five fixtures then drains the backlog before scheduling expiry",async t=>{
  const {pick,alarms,provider,fire,read}=setup(t);
  provider.mock.mockImplementation(async url=>Response.json({...result,id:Number(url.split("/").pop())}));
  for(let id=101;id<=106;id++) await pick(alice,12,{...fixture,match:id});
  const due=fixture.kickoff+hour;
  await fire(due);
  assert.equal(provider.mock.callCount(),5);
  assert.equal(alarms.at(-1),due+1000);
  await fire(due+1000);
  assert.equal(provider.mock.callCount(),6);
  assert.equal((await read(null)).leaders[0].points,6);
  const expiry=fixture.kickoff+90*24*hour;
  assert.equal(alarms.at(-1),expiry);
  await fire(expiry);
  assert.deepEqual((await read(alice)).mine,[]);
  assert.equal(alarms.length,3);
});

test("provider failures back off and unresolved picks become void without points",async t=>{
  const {pick,alarms,provider,fire,read}=setup(t);
  provider.mock.mockImplementation(async()=>Response.json({}, {status:503}));
  await pick(alice,12);
  await fire(fixture.kickoff+hour);
  assert.equal(alarms.at(-1),fixture.kickoff+1.5*hour);
  await fire(fixture.kickoff+13*hour);
  assert.equal(alarms.at(-1),fixture.kickoff+19*hour);
  assert.equal((await read(alice)).mine[0].outcome,"pending");
  await fire(fixture.kickoff+7*24*hour+1);
  assert.equal((await read(alice)).mine[0].outcome,"void");
  assert.deepEqual((await read(null)).leaders,[]);
  assert.equal(alarms.at(-1),fixture.kickoff+90*24*hour);
});

test("changing a pick replaces one vote and anonymous readers see aggregates only",async t=>{
  const {pick,read,alarms}=setup(t);
  assert.equal((await pick(alice,12)).status,200);
  assert.equal(alarms[0],fixture.kickoff+hour);
  await pick(alice,13);
  await pick(bob,13);
  const data=await read(null);
  assert.deepEqual(data.mine,[]);
  assert.equal(data.alias,null);
  assert.deepEqual(data.totals,[{match:101,team:13,n:2}]);
  assert.deepEqual(data.leaders,[]);
  assert.equal((await read(alice)).mine.length,1);
  assert.equal((await read(alice)).mine[0].team,13);
  assert.equal(JSON.stringify(data).includes(alice),false);
});
test("rejects unrecognized teams, missing player, changed participants and deadline extensions",async t=>{
  const {pick,at,read}=setup(t);
  assert.equal((await pick(null,12)).status,409);
  assert.equal((await pick(alice,14)).status,409);
  await pick(alice,12);
  assert.equal((await pick(alice,12,{...fixture,b:15})).status,409);
  at(fixture.kickoff);
  assert.equal((await pick(bob,13)).status,409);
  assert.equal((await pick(alice,13,{...fixture,kickoff:start+4*hour})).status,409);
  assert.deepEqual((await read(null)).totals,[]);
});
test("awards one point, counts a miss and discloses only aliases",async t=>{
  const {pick,at,read,board}=setup(t);
  await pick(alice,12);
  await pick(bob,13);
  at(start+3*hour);
  await board.alarm();
  await board.alarm();
  assert.equal((await read(alice)).mine[0].outcome,"correct");
  assert.equal((await read(bob)).mine[0].outcome,"missed");
  const guest=await read(null);
  assert.deepEqual(guest.leaders,[{alias:alice.slice(0,8),points:1,played:1},{alias:bob.slice(0,8),points:0,played:1}]);
  assert.equal(JSON.stringify(guest).includes(alice),false);
  at(fixture.kickoff+90*24*hour);
  await board.alarm();
  assert.deepEqual((await read(alice)).mine,[]);
  assert.deepEqual((await read(null)).leaders,[]);
});
test("late picks, forfeits, cancellations, draws and replaced participants are void",async t=>{
  const {provider,board,pick,at,read}=setup(t);
  const changes=[{begin_at:new Date(start).toISOString()},{forfeit:true},{status:"canceled"},{draw:true},{opponents:[]}];
  provider.mock.mockImplementation(async url=>{
    const id=Number(url.split("/").pop());
    return Response.json({...result,id,...changes[id-101]});
  });
  for (const index of changes.keys()){
    await pick(alice,12,{...fixture,match:101+index});

  }
  at(start+3*hour);
  await board.alarm();
  const data=await read(alice);
  assert.equal(data.mine.length,changes.length);
  assert.ok(data.mine.every(v=>v.outcome==="void"));
  assert.deepEqual(data.leaders,[]);
});
test("mismatched result stays pending until an authoritative retry",async t=>{
  const {board,at,read,pick,provider}=setup(t);
  await pick(alice,12);
  at(start+3*hour);
  provider.mock.mockImplementationOnce(async()=>Response.json({...result,id:444}));
  await board.alarm();
  assert.equal((await read(alice)).mine[0].outcome,"pending");
  at(start+4*hour);
  await board.alarm();
  assert.equal((await read(alice)).mine[0].outcome,"correct");
});
test("deletion is scoped to the requester and removes orphaned fixtures",async t=>{
  const {call,pick,read,board}=setup(t);
  await pick(alice,12);
  await pick(bob,13);
  await pick(alice,12,{...fixture,match:202});
  assert.equal((await call({action:"delete",player:alice})).deleted,true);
  assert.deepEqual((await read(alice)).mine,[]);
  assert.deepEqual((await read(bob)).totals,[{match:101,team:13,n:1}]);
  assert.equal(board.query("SELECT COUNT(*) AS n FROM fixtures")[0].n,1);
});
