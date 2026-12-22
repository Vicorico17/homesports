import Link from "next/link";
import { getGridSeries } from "@/lib/grid";
import { gridFeature } from "@/lib/grid-feature";
import { verifiedGridHistory } from "@/lib/grid-history";
import "./archive.css";

export async function Archive({ featured = false }: { featured?: boolean }) {
  const records = [...verifiedGridHistory].sort((a,b) => b.date.localeCompare(a.date));
  const verified = (await Promise.all(records.map(async record =>
    gridFeature(record.id, await getGridSeries(record.id))
  ))).filter(record => record !== null);
  if (!verified.length) return <p>Historical GRID statistics are unavailable right now. <Link href="/results">Browse standard results →</Link></p>;
  return <section className="grid-archive" aria-label="Verified historical coverage">
    {(featured ? verified.slice(0,1) : verified).map(record => <article key={record.id}>
      <div>
        <span className="eyebrow">{record.labels.length ? "ENHANCED STATS" : "SERIES SUMMARY"} · COMPLETED</span>
        <h2>{record.title}</h2>
        <time dateTime={record.date}>{new Date(record.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>
        <h3>{record.teams.join(" vs ")}</h3>
        {!!record.labels.length && <ul aria-label="Available statistics">{record.labels.map(label => <li key={label}>{label}</li>)}</ul>}
      </div>
      <Link prefetch={false} href={"/premium/"+record.id}>View stats & reveal scores →</Link>
    </article>)}
  </section>;
}
