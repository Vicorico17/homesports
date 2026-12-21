import Link from "next/link";
import type { Meeting } from "@/lib/prior-meetings";
import type { Game } from "@/lib/game";
import "./meetings.css";

export function Meetings({rows, teams, game}: {rows: Meeting[] | null; teams: string[]; game: Game}) {
  const wins = rows?.filter(m => m.left > m.right).length ?? 0;
  return <section className="meetings">
    <h2>Head-to-head</h2>
    {!rows ? <p>Previous meetings could not be verified for this matchup.</p> : !rows.length ?
      <p>No decisive meetings found in the available PandaScore histories.</p> :
      <details>
        <summary>Show {rows.length} previous {rows.length === 1 ? "meeting" : "meetings"} and scores</summary>
        <div className="meetings-record"><span>{teams[0]}</span><strong>{wins} – {rows.length-wins}</strong><span>{teams[1]}</span></div>
        {rows.map(m=><Link prefetch={false} key={m.id} href={"/match/"+m.id+"?game="+game}>
          <span><time dateTime={m.end}>{m.end.slice(0,10)}</time>{m.league}</span>
          <strong>{m.left} – {m.right}</strong>
          <span>{teams[m.left > m.right ? 0 : 1]} won ↗</span>
        </Link>)}
        <p>Series wins across the latest five or fewer decisive meetings in available PandaScore histories. Dates in UTC. Each team’s history covers up to 100 completed matches.</p>
      </details>}
  </section>;
}
