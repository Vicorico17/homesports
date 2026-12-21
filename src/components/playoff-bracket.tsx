"use client";
import {useState} from "react";
import "./competition-tools.css";
import { LiveBadge } from "@/components/live-badge";
import { MatchPreviewLink } from "@/components/match-preview-link";
import { layoutBracket, roundLabel, scoreFor, type BracketMatch } from "@/lib/bracket";

export function PlayoffBracket({ matches, hideScores: initialHidden = false, matchPreviews = false }: { matches: BracketMatch[]; hideScores?: boolean; matchPreviews?: boolean }) {
  const [hideScores,setHideScores]=useState(initialHidden);
  const [team,setTeam]=useState("");
  const names=[...new Set(matches.flatMap(m=>m.opponents?.flatMap(o=>o.opponent?.name?[o.opponent.name]:[])??[]))].sort();
  const includesTeam=(match:BracketMatch)=>!!team && !!match.opponents?.some(o=>o.opponent?.name===team);
  if (!matches.length) return <p className="empty">No bracket is available for this competition yet.</p>;
  const labels = new Map(matches.map((match, index) => [match.id, `M${index + 1}`]));
  return <div className="playoff-bracket"><div className="competition-tools">
      <select aria-label="Highlight team path" value={team} onChange={event=>setTeam(event.target.value)}>
        <option value="">All teams</option>
        {names.map(name=><option key={name}>{name}</option>)}
      </select>
      <button aria-pressed={hideScores} onClick={()=>setHideScores(!hideScores)}>{hideScores?"Show scores":"Hide scores"}</button>
      {team && <small aria-live="polite">{matches.filter(includesTeam).length} matches for {team}</small>}
    </div><p className="bracket-hint">Published bracket · Solid lines: winners · Dashed lines: loser drops · All times UTC</p>{layoutBracket(matches).map(lane => <section className="bracket-lane" key={lane.name} aria-label={lane.name}><h3>{lane.name}</h3><div className="bracket-board" tabIndex={0} role="region" aria-label={`${lane.name}, scroll to see all rounds`}><div style={{ width: lane.width, minWidth: lane.width }}><div className="bracket-headers">{lane.rounds.map((round, index) => <h4 key={index}>{[...new Set(round.map(roundLabel))].join(" / ") || `Round ${index + 1}`}</h4>)}</div><div className="bracket-canvas" style={{ height: lane.height }}>{lane.sections.map(section => <h4 className="bracket-section-label" key={section.name} style={{ top: section.y }}>{section.name}</h4>)}<svg className="bracket-connectors" width={lane.width} height={lane.height} aria-hidden="true">{lane.edges.map(edge => <path key={edge.key} strokeDasharray={edge.loser ? "4 4" : undefined} d={`M ${edge.from.x + 256} ${edge.from.y} H ${edge.to.x - 16} V ${edge.to.y} H ${edge.to.x}`} />)}</svg>{lane.rounds.flat().map(match => {
    const position = lane.positions.get(match.id)!;
    const scores = [scoreFor(match, 0), scoreFor(match, 1)];
    const date = new Date(match.scheduled_at ?? match.begin_at ?? "");
    const time = Number.isFinite(date.getTime()) ? `${date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })} · ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}` : "Date TBD";
    return <article data-focus={includesTeam(match)} data-muted={!!team && !includesTeam(match)} className={`bracket-match${matchPreviews ? " match-preview-card bracket-with-preview" : ""}${match.status === "running" ? " is-live" : ""}`} key={match.id} style={{ left: position.x, top: position.y - 50 }} aria-label={match.name}><div className="bracket-meta"><span title={roundLabel(match)}>{labels.get(match.id)} · {roundLabel(match)}</span><span>{match.status === "running" ? <LiveBadge /> : match.status === "finished" ? "Finished" : match.status === "canceled" ? "Canceled" : time}</span></div>{[0, 1].map(index => {
      const team = match.opponents?.[index]?.opponent;
      const ref = match.previous_matches?.[index];
      const name = team?.name || (ref?.match_id ? `${ref.type === "loser" ? "Loser" : "Winner"} of ${labels.get(ref.match_id) ?? `#${ref.match_id}`}` : "TBD");
      const winner = !hideScores && match.status === "finished" && (match.winner_id != null ? team?.id === match.winner_id : scores[index] != null && scores[1 - index] != null && scores[index]! > scores[1 - index]!);
      return <div className={`bracket-team${winner ? " is-winner" : ""}`} key={index}>{team?.image_url ? <img src={team.image_url} alt="" /> : <i>{team?.name?.slice(0, 1) || "?"}</i>}<span title={name}>{name}</span><b>{hideScores ? "—" : scores[index] ?? "—"}</b></div>;
    })}{matchPreviews && <MatchPreviewLink id={match.id} name={match.name ?? "Worlds series"} />}</article>;
  })}</div></div></div></section>)}</div>;
}
