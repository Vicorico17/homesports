import {useEffect,useState} from "react";
import type {Game} from "@/lib/game";
import type {Match} from "@/lib/matches";
import {eligible,voteShare,votingWindow,type Board} from "@/lib/predictions";
import {SharePick} from "./share-pick";

type Estimate={a:number;b:number;values:number[]|null};
export function usePicks(game:Game,matches:Match[],healthy:boolean,now:number|null){
  const ids=healthy && now?matches.filter(m=>eligible(m,now)).map(m=>m.id).join(","):"";
  const url="/api/predictions?game="+game+"&matches="+ids;
  const [data,setData]=useState<{url:string;board:Board}|null>(null);
  const [forms,setForms]=useState<Record<number,Estimate>>({});
  const [busy,setBusy]=useState(0);
  const [failure,setFailure]=useState(0);
  useEffect(()=>{
    if(!ids || busy) return;
    const controller=new AbortController();
    const update=()=>fetch(url,{signal:controller.signal,cache:"no-store"}).then(async r=>{
      if(!r.ok) throw Error();
      const board=await r.json();
      if(!controller.signal.aborted)setData({url,board});
    }).catch(()=>{if(!controller.signal.aborted)setData(null)});
    void update();
    const timer=setInterval(()=>{if(!document.hidden)void update()},60000);
    return ()=>{controller.abort();clearInterval(timer)};
  },[ids,url,busy]);
  useEffect(()=>{
    if(!ids)return;
    const controller=new AbortController();
    const list=ids.split(",");
    async function load(){
      for(let i=0;i<list.length;i+=6){
        const r=await fetch("/api/form-chances?game="+game+"&ids="+list.slice(i,i+6).join(","),{signal:controller.signal});
        if(!r.ok)return;
        const batch=await r.json();
        if(!controller.signal.aborted)setForms(old=>({...old,...batch}));
      }
    }
    const timer=setTimeout(()=>void load().catch(()=>{}),250);
    return ()=>{controller.abort();clearTimeout(timer)};
  },[game,ids]);
  async function pick(match:number,team:number){
    if(busy)return;
    setBusy(match);setFailure(0);
    try{
      const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({match,team})});
      if(!r.ok)throw Error();
      setData({url,board:await r.json()});
    }catch{setFailure(match)}finally{setBusy(0)}
  }
  return {game,now,forms,board:data?.url===url?data.board:null,busy,pick,failure,healthy};
}

export function QuickPicks({match,state,hero=false}:{match:Match;state:ReturnType<typeof usePicks>;hero?:boolean}){
  const {game,now,forms,board,busy,pick,failure,healthy}=state;
  const f=healthy && now && eligible(match,now);
  if(!f || !now)return null;
  const form=forms[f.match];
  const values=form?.a===f.a && form.b===f.b && form.values;
  const chosen=board?.mine.find(p=>p.match===f.match)?.team;
  const counts=[f.a,f.b].map(id=>board?.totals.find(t=>t.match===f.match && t.team===id)?.n??0);
  const fans=voteShare(counts[0],counts[1]);
  const closed=votingWindow(f,board?.deadlines.find(d=>d.match===f.match),now).closed;
  return <div className="quick">
    {values && <><div className="forecast"><b>{f.home} {values[0]}%</b><span>Form estimate</span><b>{values[1]}% {f.away}</b></div>
      <div className="meter"><i style={{width:values[0]+"%"}}/></div></>}
    {!hero && (board && !closed ? <>
      <div className="pick-caption"><span aria-live="polite">{failure===f.match?"Check pick below or retry":busy===f.match?"Saving...":chosen?"Your pick saved":"Pick a winner"}</span>
      {chosen && <SharePick f={f} team={chosen} game={game}/>}</div>
      <div className="vote-row">{[f.a,f.b].map((id,i)=><button key={id} disabled={!!busy} aria-pressed={chosen===id} onClick={()=>pick(f.match,id)}>{i?f.away:f.home}</button>)}</div>
      {fans && <small>Fan picks ({counts[0]+counts[1]}) &nbsp; {fans[0]}% / {fans[1]}%</small>}
    </>:<a href={"/predictions?game="+game}>{closed?"Picks closed":"Community picks"}</a>)}
  </div>;
}
