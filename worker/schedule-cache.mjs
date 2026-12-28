import {createPandaClient} from "../src/lib/panda-client.ts";

// One shared, server-only object for both games. Only the ten schedule pages
// below may use the provider credential. Persist pages across isolate restarts.
export class ScheduleCache {
  constructor(ctx,env){
    this.storage=ctx.storage;
    this.client=createPandaClient({
      fetch:(url,opts)=>fetch(url,{headers:opts.headers,signal:opts.signal}),
      getToken:()=>env.PANDASCORE_API_KEY,defaultCooldownSeconds:120
    });
    this.pending=new Map();
    this.memory=new Map();
  }
  async fetch(request){
    const path=new URL(request.url).pathname.slice(1);
    const match=/^(lol|valorant)\/(running|upcoming|past)\/([12])$/.exec(path);
    if(!match || (match[2]==="running" && match[3]==="2"))return new Response(null,{status:404});
    if(!this.pending.has(path)){
      this.pending.set(path,this.page(path,...match.slice(1)).finally(()=>this.pending.delete(path)));
    }
    return Response.json(await this.pending.get(path));
  }
  async page(key,game,kind,page){
    const ttl=kind==="running"?60:kind==="upcoming"?300:page==="2"?600:120;
    let saved=this.memory.get(key);
    if(!saved){
      const meta=await this.storage.get(key);
      if(meta){
        const pieces=await this.storage.get(Array.from({length:meta.count},(_,i)=>key+":"+i));
        if(pieces.size===meta.count){
          const bytes=new Uint8Array(meta.size);
          for(let i=0;i<meta.count;i++)bytes.set(pieces.get(key+":"+i),i*96000);
          saved=JSON.parse(new TextDecoder().decode(bytes));
          this.memory.set(key,saved);
        }
      }
    }
    if(saved && saved.at+ttl*1000>Date.now())return saved;
    const until=await this.storage.get("cooldown")||0;
    let result={status:429,data:null,sourceDate:null};
    if(until<=Date.now()){
      const sort=kind==="past"?"-scheduled_at":"begin_at";
      result=await this.client.request(game+"/matches/"+kind+"?sort="+sort+"&per_page=100&page="+page,ttl);
      if(result.status===429){
        const deadline=Date.now()+1000*Math.max(60,result.retryAfterSeconds||120);
        await this.storage.transaction(async tx=>tx.put("cooldown",Math.max(deadline,await tx.get("cooldown")||0)));
      }
    }
    if(Array.isArray(result.data) && result.data.every(m=>m && Number.isSafeInteger(m.id) && typeof m.name==="string")){
      const value={...result,at:Date.now()};
      this.memory.set(key,value);
      const bytes=new TextEncoder().encode(JSON.stringify(value));
      const count=Math.ceil(bytes.length/96000);
      if(count<=60){
        const entries={[key]:{count,size:bytes.length}};
        for(let i=0;i<count;i++) entries[key+":"+i]=bytes.slice(i*96000,(i+1)*96000);
        try{await this.storage.put(entries)}catch{console.warn("Schedule snapshot persistence failed")}
      }
      return value;
    }
    // Never represent a cached running score as live after a failed refresh.
    if(kind!=="running" && saved && Date.now()-saved.at<86400000){
      return {...saved,status:result.status,stale:true};
    }
    return {...result,data:null};
  }
}
