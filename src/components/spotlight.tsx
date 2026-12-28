import {QuickPicks,type usePicks} from "./quick-picks";
import Link from "next/link";
import { useState } from "react";
import type { MatchFeed } from "@/lib/matches";
import { gamePath } from "@/lib/game";
import { recentResults, spotlight } from "@/lib/dashboard";
import { startsIn, timeLabel } from "@/lib/matchboard-time";
import { MatchStreamLinks } from "./match-stream-links";

export function Spotlight({feed, now,picks}: {picks:ReturnType<typeof usePicks>;feed: MatchFeed; now: number | null}) {
  const [scores, setScores] = useState(false);
  const match = spotlight(feed.matches);
  const recent = recentResults(feed.matches);
  const prefix = gamePath(feed.game);
  if (!match || feed.demo) return null;
  const live = match.status === "running";
  return <section className="highlights" aria-label="Match highlights">
    <div className="duel">
      <div className="duel-meta"><strong>{live ? "● LIVE NOW" : now && Date.parse(match.beginAt)-now>86400000?"NEXT FIXTURE":"UP NEXT"}</strong><span>{match.league} · BO{match.bestOf}</span></div>
      <h1>{match.opponents.map((team,i) => <span key={i}>
        {team.imageUrl ? <img src={team.imageUrl} alt="" /> : <b>{team.name[0]}</b>}
        {team.name}
      </span>)}<em>{live ? match.opponents.map(t => t.score ?? "–").join(" : ") : "VS"}</em></h1>
      <QuickPicks state={picks} match={match} hero/><div className="duel-actions">
        <span>{timeLabel(match.beginAt, match.status, now !== null)}{!live && now !== null && " · " + startsIn(match.beginAt,now)}</span>
        <Link prefetch={false} href={"/match/"+match.id+"?game="+feed.game}>Match preview ↗</Link>
      </div>
      {live && <MatchStreamLinks streams={match.streams} status={match.status} matchId={match.id} matchName={match.name} league={match.league}/>}
    </div>
    {!!recent.length && <div className="recap">
      <div><h2>Recent results</h2><button aria-pressed={scores} onClick={()=>setScores(!scores)}>{scores ? "Hide scores" : "Show scores"}</button></div>
      {recent.map(m => <Link prefetch={false} key={m.id} href={"/match/"+m.id+"?game="+feed.game}>
        <span><small>{m.league}</small>{m.opponents.map(t=>t.name).join(" vs ")}</span>
        <strong>{scores ? m.opponents.map(t=>t.score ?? "–").join(" : ") : "↗"}</strong>
      </Link>)}
      <Link href={prefix+"/results"}>All results →</Link>
    </div>}
  </section>;
}
