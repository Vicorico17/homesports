import { Archive } from "./archive";
import Link from "next/link";
import { getGridCatalog } from "@/lib/grid";
import { connection } from "next/server";

export const metadata = { title: "Premium data · Always free", description: "Explore free GRID match statistics and upcoming coverage.", alternates: { canonical: "/premium" } };

export default async function Premium() {
  await connection();
  const catalog = await getGridCatalog();
  const fixtures = catalog.series.filter(series => !series.isTest)
    .sort((a,b)=>Date.parse(a.scheduledAt)-Date.parse(b.scheduledAt));
  return <main className="shell premium-page">
    <Link href="/">← All matches</Link>
    <p className="eyebrow">PREMIUM DATA · FREE FOR EVERYONE</p>
    <h1>Match stats</h1>
    <p>Explore detailed stats from GRID without an account or subscription. Scores stay hidden until you open a match.</p>
    <nav className="coverage-links" aria-label="Results and schedule">
      <Link href="/premium/results">Enhanced results →</Link>
      <Link href="/results">All results</Link>
      <a href="#coverage">Schedule ↓</a>
    </nav>
    <Archive featured />
    <h2 id="coverage">GRID schedule</h2>
    <p>Today and the next two days in UTC. Detailed stats vary by match.</p>
    {fixtures.length ? <div className="cards">{fixtures.map(series =>
      <article className="match" key={series.id}>
        <p>{series.tournament}</p>
        <h3>{series.teams.join(" vs ") || "Teams pending"}</h3>
        <p><time dateTime={series.scheduledAt}>{new Date(series.scheduledAt).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})} UTC</time></p>
        <Link href={`/premium/${series.id}`}>View data &amp; reveal scores →</Link>
      </article>)}</div> :
      <p className="coverage-empty">{catalog.status === "ready" ? "No confirmed GRID matches in this window." : "GRID coverage is temporarily unavailable."} Check the full schedules below or make a prediction.</p>}
    {catalog.partial && <p>GRID returned only part of the schedule.</p>}
    <nav className="coverage-links" aria-label="Full schedules and predictions">
      <Link href="/">League of Legends</Link>
      <Link href="/valorant">Valorant</Link>
      <Link href="/predictions">Make a prediction →</Link>
    </nav>
    <p>Data source: GRID Open Access</p>
  </main>;
}
