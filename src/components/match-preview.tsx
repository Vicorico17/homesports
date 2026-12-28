"use client";

import { Meetings } from './meetings';
import type { Meeting } from '@/lib/prior-meetings';
import Link from "next/link";
import { LiveBadge } from "@/components/live-badge";
import { MatchStreamLinks } from "@/components/match-stream-links";
import { useState, useSyncExternalStore } from "react";
import { WorldsTeam } from "@/components/worlds-team";
import { gamePath, gameName, type Game } from "@/lib/game";
import type { Match } from "@/lib/matches";
import { MatchRosters } from "@/components/match-rosters";
import type { RosterSnapshot } from "@/lib/roster-integrity";
import type { TeamForm } from "@/lib/match-preview";

const subscribe = () => () => {};
export function MatchPreview({ breakdown, meetings, match, game, forms, chances, sourceStatus, rosters }: { breakdown?: React.ReactNode; meetings: Meeting[] | null; match: Match; game: Game; forms: TeamForm[]; chances: [number, number] | null; sourceStatus: string; rosters: RosterSnapshot[] }) {
  const [showScores, setShowScores] = useState(false);
  const local = useSyncExternalStore(subscribe, () => true, () => false);
  const start = match.beginAt || match.scheduledAt || "";
  const time = Number.isFinite(Date.parse(start)) ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", ...(local ? {} : { timeZone: "UTC" }) }).format(new Date(start)) : "Time to be announced";
  const prefix = gamePath(game);
  return <main className="match-preview-page"><Link className="match-preview-back" href={prefix || "/"}>← Back to matches</Link><p className="eyebrow">{gameName(game).toUpperCase()} · {match.league}</p><h1>{sourceStatus === "finished" ? "Match results" : sourceStatus === "running" ? "Live match" : "Match preview"}</h1><div className="match-preview-meta"><span>{sourceStatus === "running" ? <LiveBadge /> : sourceStatus === "finished" ? "FINISHED" : sourceStatus === "not_started" ? "UPCOMING" : sourceStatus.toUpperCase()}</span><time dateTime={start || undefined}>{!match.beginAt && start ? "Scheduled · " : ""}{time}{time !== "Time to be announced" ? local ? " · Your local time" : " UTC" : ""}</time><span>Best of {match.bestOf}</span></div>
    <section className="match-preview-versus" aria-label="Teams">{[0, 1].map(index => <div key={index}><WorldsTeam game={game} team={match.opponents[index] ?? { name: "Team to be announced" }} />{chances && <strong className="match-preview-chance">{chances[index]}<small>%</small></strong>}{showScores && ["running", "finished"].includes(sourceStatus) && <span className="match-preview-score">Series score: {match.opponents[index]?.score ?? "—"}</span>}</div>)}</section>
    {["running", "finished"].includes(sourceStatus) && <button className="match-preview-score-toggle" aria-pressed={showScores} onClick={() => setShowScores(value => !value)}>{showScores ? "Hide series scores" : "Show series scores"}</button>}
    {breakdown}
    {match.opponents.length === 2 && <Meetings rows={meetings} teams={match.opponents.map(team => team.name)} game={game} />}
    <MatchRosters teams={match.opponents} rosters={rosters} game={game} />
    <section className="match-preview-estimate" aria-labelledby="win-chances-title"><h2 id="win-chances-title">{sourceStatus === "running" ? "Pre-series win chances" : "Win chances"}</h2>{chances ? <><p className="match-preview-estimate-label">FORM-BASED ESTIMATE · NOT LIVE ODDS</p><div className="match-preview-bar" role="img" aria-label={`${match.opponents[0].name}: ${chances[0]} percent; ${match.opponents[1].name}: ${chances[1]} percent`}><span style={{ width: `${chances[0]}%` }} /><span style={{ width: `${chances[1]}%` }} /></div><p>A rough comparison of each team’s recent series results. It does not account for opponent strength, roster changes, champion drafts, or the current series score.</p><div className="match-preview-form">{forms.map((form, index) => <div key={index}><h3>{match.opponents[index].name}</h3><p>{form.wins} wins · {form.losses} losses</p><div aria-label={`Recent results, newest first: ${form.results.join(", ")}`}>{form.results.map((result, position) => <span key={position} className={result === "W" ? "form-win" : "form-loss"}>{result}</span>)}</div><small>Newest result first</small></div>)}</div><details><summary>How this estimate works</summary><p>We use up to 10 completed series per team from the preceding 180 days, ending before this series starts. At least five valid results per team are required. Each win rate is smoothed with two additional wins and two losses; the two teams’ win/loss odds are then compared and normalized to 100%. This heuristic has not been calibrated as a predictive model.</p><p>Source: PandaScore match results. Percentages are rounded. No bookmaker or in-game data is used.</p></details></> : <p>{sourceStatus === "finished" ? "This series has finished. Reveal the scores above to see the result." : !["not_started", "running"].includes(sourceStatus) ? "Win estimates are not shown for this match status." : match.opponents.length !== 2 ? "Win chances will be available after both teams are confirmed and enough recent results are available." : "Not enough verified recent results to estimate win chances. At least five completed series per team are needed."}</p>}</section>
    <div className="match-preview-actions"><Link href={`${prefix}/competition/${match.tournamentId}`}>View competition →</Link><MatchStreamLinks streams={match.streams} status={sourceStatus} matchId={match.id} matchName={match.name} league={match.league} /></div>
  </main>;
}
