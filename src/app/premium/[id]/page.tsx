import { GameLabel, GameStats } from "@/components/game-stats";
import Link from "next/link";
import { verifiedHistoricalSeries } from "@/lib/grid-history";
import { notFound } from "next/navigation";
import { getGridSeries, getGridCatalog } from "@/lib/grid";
import type { StatGroup } from "@/lib/final-details";
export const revalidate = 60;
export const metadata = { title: "Premium match data · Free", robots: { index: false } };
function Stats({ group }: { group?: StatGroup }) {
  if (!group || (!group.fields.length && !group.groups.length)) return null;
  return <details className="premium-stats"><summary>{group.title}</summary><dl>{group.fields.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value == null ? "—" : typeof field.value === "boolean" ? field.value ? "Yes" : "No" : field.value}{field.unit ? ` ${field.unit}` : ""}</dd></div>)}</dl>{group.groups.map((child, i) => <Stats key={i} group={child} />)}</details>;
}
export default async function PremiumMatch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^\d{1,20}$/.test(id)) notFound();
  const [feed, catalog] = await Promise.all([getGridSeries(id), getGridCatalog()]); const state = feed.state;
  const listing = catalog.series.find(series => series.id === id);
  const history = verifiedHistoricalSeries(id, feed);
  const provenance = history ? "Verified historical competition · Completed match" : listing?.isTest ? "PROVIDER TEST DATA · Not a real live fixture" : !listing ? "Unverified fixture · Provider snapshot only" : "Competition fixture";
  return <main className="shell premium-page"><Link href="/premium">← GRID coverage</Link><p className="eyebrow">PREMIUM DATA · ALWAYS FREE</p>{!state ? <><h1>Data not available yet.</h1><p>{feed.status === "pending" ? "GRID has not published a snapshot for this series yet." : "This series is unavailable or outside our current GRID coverage."}</p><Link href="/">Browse standard matches →</Link></> : <><p role="status">{provenance}</p><h1>{state.teams.map(t => t.name).join(" vs ")}</h1><p>{state.finished ? "Completed · Historical snapshot" : state.started ? "Snapshot in progress · Not proof of live competition" : "Upcoming"} · {feed.coverage === "full" ? "Detailed coverage" : "Basic coverage only"}</p><p>GRID source update: {state.updatedAt ? new Date(state.updatedAt).toUTCString() : "Not supplied"}. Refresh this page for the latest available snapshot. Missing fields are not estimated.</p><h2>Series</h2><div className="cards">{state.teams.map(team => <article className="match" key={team.id}><h3>{team.name} · {team.score ?? "—"}</h3><p>Kills {team.kills ?? "—"} · Deaths {team.deaths ?? "—"}</p><Stats group={team.details} /></article>)}</div><Stats group={state.details} />{state.games.map((game,index) => <details className="premium-game" open={index===0} key={game.id}><summary><GameLabel game={game}/></summary><GameStats game={game}/><details><summary>Detailed snapshot</summary><Stats group={game.details} />{game.teams.map(team => <section key={team.id}><h3>{team.name}</h3><p>Kills {team.kills ?? "—"} · Deaths {team.deaths ?? "—"} · Net worth {team.netWorth ?? "—"}</p><Stats group={team.details} />{team.players.map(player => <details key={player.id}><summary>{player.name}{player.champion ? ` · ${player.champion}` : ""} · {player.kills ?? "—"}/{player.deaths ?? "—"}/{player.assists ?? "—"}</summary><p>Net worth {player.netWorth ?? "—"} · Vision {player.vision ?? "—"} · Damage (all targets) {player.damage ?? "—"}</p><Stats group={player.details} /></details>)}</section>)}</details></details>)}<p>Official source: GRID. Premium describes richer coverage, not paid access. Coverage differs by match; the current feed is a snapshot, not a play-by-play event stream.</p></>}</main>;
}
