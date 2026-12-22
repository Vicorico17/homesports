import { Archive } from "./archive";
import Link from "next/link";
import { getGridCatalog } from "@/lib/grid";
import { connection } from "next/server";
export const metadata = { title: "Premium data · Always free", description: "Explore GRID-covered matches. Premium means richer data, not a subscription.", alternates: { canonical: "/premium" } };
export default async function Premium() {
  await connection();
  const catalog = await getGridCatalog();
  const fixtures = catalog.series.filter(series => !series.isTest);
  return <main className="shell premium-page"><Link href="/">← All matches</Link><p className="eyebrow">PREMIUM DATA · FREE FOR EVERYONE</p><h1>More of the game.</h1><p>GRID match coverage, with deeper statistics when available. No subscription or account. Other matches remain on our PandaScore matchboards.</p><nav><Link href="/">League matches</Link> · <Link href="/valorant">Valorant matches</Link> · <Link href="/premium/results">Enhanced results</Link> · <Link href="/results">All results</Link></nav><Archive featured /><h2>Explore GRID coverage</h2><p>Today and the next two days, in UTC. A listed fixture does not guarantee a detailed snapshot; open it to check available statistics.</p>{fixtures.length ? <div className="cards">{fixtures.map(series => <article className="match" key={series.id}><p>{series.tournament}</p><h3>{series.teams.join(" vs ") || "Teams pending"}</h3><p><time dateTime={series.scheduledAt}>{new Date(series.scheduledAt).toUTCString()}</time></p><Link href={`/premium/${series.id}`}>View available data · may reveal scores →</Link></article>)}</div> : <p className="empty">{catalog.status === "ready" ? "No verified competition fixtures are available from GRID in this window. Provider test fixtures are not shown." : "GRID coverage is temporarily unavailable. Standard matchboards are still available."}</p>}{catalog.partial && <p>This is a partial provider listing, not the full schedule.</p>}<p>Data source: GRID Open Access. Availability varies by tournament and account access.</p></main>;
}
