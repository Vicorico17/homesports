"use client";
import {SharePick} from "@/components/share-pick";
import {pickStats} from "@/lib/predictions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { votingWindow, voteShare, type Board, type Fixture } from "@/lib/predictions";
import { gamePath, type Game } from "@/lib/game";

export function Predictions({game,fixtures,healthy}:{game:Game;fixtures:Fixture[];healthy:boolean}) {
  const [board,setBoard]=useState<Board|null>(null);
  const [message,setMessage]=useState("");
  const [tab,setTab]=useState<"fixtures"|"history">("fixtures");
  const [busy,setBusy]=useState(false);
  const [limit,setLimit]=useState(8);
  const [clock,setClock]=useState(0);
  const [query,setQuery]=useState("");
  const [league,setLeague]=useState("");
  const [remaining,setRemaining]=useState(false);
  const router=useRouter();
  const [revision,refresh]=useState(0);
  const [readError,setReadError]=useState(false);
  const url="/api/predictions?game="+game+"&matches="+fixtures.map(f=>f.match).join(",");
  useEffect(()=>{
    const resume=()=>{
      if(!busy && document.visibilityState==="visible"){
        refresh(n=>n+1);
        router.refresh();
      }
    };
    window.addEventListener("focus",resume);
    return ()=>window.removeEventListener("focus",resume);
  },[busy,router]);
  useEffect(()=>{
    if(busy) return;
    const controller=new AbortController();
    const update=()=>setClock(Date.now());
    const timer=setInterval(update,15000);
    update();
    fetch(url,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      if(!response.ok) throw Error();
      const data=await response.json();
      if(!controller.signal.aborted) {setBoard(data);setReadError(false)}
    }).catch(()=>{if(!controller.signal.aborted)setReadError(true)});
    return ()=>{clearInterval(timer);controller.abort()};
  },[url,busy,revision]);
  async function submit(match?:number,team?:number) {
    if(busy || (!match && !confirm("Permanently remove your picks and ranking for both games?"))) return;
    setBusy(true);
    setMessage("");
    try {
      const response=await fetch(url,{method:match?"POST":"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({match,team})});
      const data=await response.json();
      if(!response.ok){setMessage(data.error || "Could not save your pick.");if(response.status===409)router.refresh();return}
      if(!match){location.reload();return}
      setBoard(data);
      setMessage("Pick saved. You can change it until the voting deadline.");
    } catch {setMessage("Connection interrupted. Reload to check your picks.")}
    finally {setBusy(false)}
  }
  const stats=pickStats(board?.mine??[]);
  const open=fixtures.filter(f=>f.kickoff>clock);
  const leagues=Array.from(new Set(open.map(f=>f.league))).sort();
  const picked=new Set(board?.mine.map(p=>p.match));
  const filtered=open.filter(f=>
    (!league || league===f.league) &&
    [f.home,f.away,f.league].some(label=>label.toLowerCase().includes(query.trim().toLowerCase())) &&
    (!remaining || (healthy && !!board && !readError && !picked.has(f.match) &&
      !votingWindow(f,board.deadlines?.find(d=>d.match===f.match),clock).closed))
  );
  const format=(time:number)=>new Date(time).toLocaleString("en-GB",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:clock?undefined:"UTC"})+(clock?"":" UTC");
  return <main className="shell picks">
    <header><Link className="brand" href="/"><span>HOME</span>SPORTS</Link><a href={gamePath(game)||"/"}>← Matchboard</a></header>
    <div className="pick-title"><div><p className="eyebrow">COMMUNITY PICKS</p><h1>Who wins?</h1></div>
      <nav aria-label="Prediction game"><a aria-current={game==="lol"?"page":undefined} href="/predictions">League of Legends</a><a aria-current={game==="valorant"?"page":undefined} href="/predictions?game=valorant">Valorant</a></nav></div>
    <p>Choose a winner before voting closes. Each correct series winner earns one point. No entry fees or prizes.</p>
    {stats.played>0 && <p className="streak">Recent accuracy {stats.accuracy}% across {stats.played} settled picks · Current streak {stats.current} · Best {stats.best}</p>}<div className="pick-layout">
      <section>
        <div className="pick-tabs"><button aria-pressed={tab==="fixtures"} onClick={()=>setTab("fixtures")}>Upcoming ({open.length})</button>
        <button aria-pressed={tab==="history"} onClick={()=>setTab("history")}>My picks ({board?.mine.length ?? 0})</button><a className="jump-ranks" href="#rankings">Leaderboard ↓</a></div>
        <p role="status">{readError?"Picks and rankings unavailable. Reload to try again.":message || (!board?"Loading picks…":board.alias?"Playing as Fan "+board.alias:"Your first pick creates a nickname for this browser.")}</p>
        {!healthy && <p>Schedule delayed. Voting resumes when the feed recovers.</p>}
        {tab==="fixtures" ? <>
          {!open.length && <p>No confirmed matchups are open for picks yet.</p>}
          {!!open.length && <>
            <div className="pick-filters">
              <input type="search" aria-label="Search teams or leagues" placeholder="Search teams or leagues" value={query} onChange={e=>{setQuery(e.target.value);setLimit(8)}}/>
              <select aria-label="League" value={league} onChange={e=>{setLeague(e.target.value);setLimit(8)}}>
                <option value="">All leagues</option>
                {leagues.map(name=><option key={name}>{name}</option>)}
              </select>
              <button disabled={!remaining && (!board || readError || !healthy)} aria-pressed={remaining} onClick={()=>{setRemaining(!remaining);setLimit(8)}}>Still to pick</button>
            </div>
            <div className="pick-count">
              <span aria-live="polite">{filtered.length ? "Showing "+Math.min(limit,filtered.length)+" of "+filtered.length : "No matching fixtures"}</span>
              {(query || league || remaining) && <button onClick={()=>{setQuery("");setLeague("");setRemaining(false);setLimit(8)}}>Clear filters</button>}
            </div>
          </>}
          {filtered.slice(0,limit).map(f=>{
            const pick=board?.mine.find(p=>p.match===f.match);
            const counts=[f.a,f.b].map(team=>board?.totals.find(t=>t.match===f.match && t.team===team)?.n ?? 0);
            const percentages=voteShare(counts[0],counts[1]);
            const {closed,deadline,rescheduled,changed}=votingWindow(f,board?.deadlines?.find(d=>d.match===f.match),clock);
            return <article key={f.match}>
              <div><b>{f.league}</b><time dateTime={new Date(f.kickoff).toISOString()}>Kickoff · {format(f.kickoff)}</time></div>
              {board && <p className="deadline">{changed?"Picks closed · teams changed":<>{rescheduled && "Rescheduled · "}{closed?"Picks closed":"Picks close"} · {format(deadline)}</>}</p>}
              <div className="pick-teams">{[f.a,f.b].map((id,i)=><button key={id} disabled={!board||readError||busy||!healthy||closed} aria-pressed={pick?.team===id} onClick={()=>submit(f.match,id)}>
                {f.images[i] && <img alt="" src={f.images[i] ?? ""} loading="lazy"/>}
                <strong>{i?f.away:f.home}</strong>
                <span>{pick?.team===id?"✓ Your pick":closed?"Closed":"Pick team"}</span>
              </button>)}</div>
              {pick && !changed && <SharePick f={f} team={pick.team} game={game}/>}{!closed && board && (percentages?<><div className="split"><i style={{width:percentages[0]+"%"}}/></div><div>{counts.map((n,i)=><small key={i}>{percentages[i]}% · {n} {n===1?"vote":"votes"}</small>)}</div></>:<small>Be the first to pick</small>)}
            </article>
          })}
          {filtered.length>limit && <button className="pick-next" onClick={()=>setLimit(limit+8)}>More matches ↓</button>}
        </>:<>
          {board && !board.mine.length && <p>No picks for this game on this browser yet.</p>}
          {!!board?.mine.length && <p>{board.mine.filter(m=>m.outcome==="correct").length} correct · {board.mine.filter(m=>m.outcome==="missed").length} missed · {board.mine.filter(m=>m.outcome==="pending").length} pending · {board.mine.filter(m=>m.outcome==="void").length} void</p>}
          {board?.mine.map(m=><article key={m.match}><div><b>{m.home} vs {m.away}</b><small>{m.outcome}</small></div><p>You chose {m.a===m.team?m.home:m.away}</p></article>)}
        </>}
      </section>
      <section className="rankings" id="rankings" tabIndex={-1}>
        <h2>Leaderboard</h2><p>Last 90 days · Top 20</p>
        {board && !board.leaders.length && <p>Rankings appear after the first verified result.</p>}
        {board?.leaders.map((row,i)=><div className="rank" key={i}><b>{i+1}</b><span>{row.alias===board.alias?"You":"Fan "+row.alias}</span><strong>{row.points} pts</strong><small>{row.played} played</small></div>)}
        <details><summary>Scoring & privacy</summary>
          <p>Pending means we’re waiting for a verified result. Correct earns one point. Missed earns zero. Void picks do not count as played.</p>
          <p>Moving kickoff later does not reopen voting. The earliest recorded deadline applies.</p>
          <p>We check PandaScore starting an hour after kickoff. Ties in points favor fewer picks. Canceled, drawn, forfeited, late or unresolved picks earn no points. Unresolved fixtures expire after seven days.</p>
          <p>Only your generated alias and record appear on the board. Clearing cookies disconnects your picks. <a href="/privacy">Privacy details</a></p>
          {board?.alias && <button disabled={busy} onClick={()=>submit()}>Delete my picks for both games</button>}
        </details>
      </section>
    </div>
  </main>;
}

