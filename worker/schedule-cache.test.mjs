import {test} from "node:test";
import assert from "node:assert/strict";
import {ScheduleCache} from "./schedule-cache.mjs";
test("shared schedule deduplicates reads and keeps a marked backup during provider cooldown",async()=>{
  const db=new Map();
  const storage={
    async get(k){return Array.isArray(k)?new Map(k.map(x=>[x,db.get(x)])):db.get(k)},
    async put(k,v){if(typeof k==="string")db.set(k,v);else for(const entry of Object.entries(k))db.set(...entry)},
    transaction(fn){return fn(storage)}
  };
  let count=0;
  const make=()=>{
    const service=new ScheduleCache({storage},{});
    service.client={async request(){
      count++;
      return count===1?{status:200,data:[{id:1,name:"Team".repeat(30000)}],sourceDate:new Date().toUTCString()}:{status:429,data:null,retryAfterSeconds:300};
    }};
    return service;
  };
  const request=new Request("https://schedule.internal/lol/upcoming/1");
  const a=make();
  await Promise.all([a.fetch(request),a.fetch(request)]);
  assert.equal(count,1);
  const b=make();
  await b.fetch(request);
  assert.equal(count,1);
  b.memory.get("lol/upcoming/1").at-=400000;
  const backup=await (await b.fetch(request)).json();
  assert.equal(backup.stale,true);
  assert.equal(backup.data[0].id,1);
  assert.equal((await (await make().fetch(new Request("https://schedule.internal/valorant/running/1"))).json()).status,429);
  assert.equal(count,2);
  assert.equal((await b.fetch(new Request("https://schedule.internal/other"))).status,404);
});
