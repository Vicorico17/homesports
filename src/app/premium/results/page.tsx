import Link from "next/link";
import { Archive } from "../archive";
import { connection } from "next/server";
export const metadata = { title: "Enhanced results · Free GRID stats", alternates: { canonical: "/premium/results" } };
export default async function EnhancedResults() {
  await connection();
  return <main className="shell premium-page"><Link href="/results">← All results</Link><p className="eyebrow">ENHANCED STATS · ALWAYS FREE</p><h1>More detail on completed games.</h1><p>Verified historical GRID coverage. These are completed matches, not live games. Open a match to reveal scores, champion picks, clocks and available player statistics. This curated archive is not a complete match history.</p><Archive /><p><Link href="/premium">Live and upcoming GRID coverage →</Link></p></main>;
}
