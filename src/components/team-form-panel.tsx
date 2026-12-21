import { teamForm, type SeriesRow } from "@/lib/team-form";
import { getGridSeries } from "@/lib/grid";
import { verifiedHistoricalSeries, verifiedGridHistory } from "@/lib/grid-history";
import "./competition-tools.css";

export function FormPanel({rows,team,game}:{rows:SeriesRow[];team:number;game:"lol"|"valorant"}){
  const games=teamForm(rows,team);
  if(!games.length) return null;
  const wins=games.filter(g=>g.us>g.them).length;
  return <section className="form-panel">
    <h2>Recent performance</h2>
    <p>Last {games.length} dated, decided series available · newest first</p>
    <div className="form-numbers">
      <span>Series <b>{wins}W · {games.length-wins}L</b></span>
      <span>Win rate <b>{Math.round(100*wins/games.length)}%</b></span>
      <span>{game==="lol"?"Games":"Maps"} <b>{games.reduce((n,g)=>n+g.us,0)}–{games.reduce((n,g)=>n+g.them,0)}</b></span>
    </div>
    <div className="form-trail">{games.map(g=><a key={g.id} href={"/match/"+g.id+"?game="+game} className={g.us>g.them?"won":""} aria-label={"Match "+g.id+", "+g.us+" to "+g.them}>{g.us}–{g.them}</a>)}</div>
  </section>;
}

export async function HistoricalPlayers({name}:{name:string}){
  const names:Record<string,string>={"gen.g":"Gen.G Esports","gen.g esports":"Gen.G Esports","bilibili gaming":"BILIBILI GAMING"};
  const target=names[name.trim().toLowerCase()];
  const series=verifiedGridHistory.find(row=>row.teams.includes(target));
  if(!series)return null;
  const feed=await getGridSeries(series.id);
  if(!verifiedHistoricalSeries(series.id,feed))return null;
  const games=feed.state?.games.filter(g=>g.finished).map(g=>({number:g.number,players:g.teams.find(t=>t.name===target)?.players.filter(p=>p.kills!=null || p.deaths!=null || p.assists!=null)})).filter(g=>g.players?.length);
  if(!games?.length)return null;
  return <section className="form-panel"><h2>Player performance</h2><p>{series.title} · Historical lineups · GRID</p>
    {games.map(g=><details key={g.number}><summary>Game {g.number} · Reveal player stats</summary>
      <table><thead><tr><th>Player</th><th>Champion</th><th>K / D / A</th></tr></thead><tbody>
        {g.players?.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.champion ?? "—"}</td><td>{[p.kills,p.deaths,p.assists].map(n=>n??"—").join(" / ")}</td></tr>)}
      </tbody></table>
    </details>)}<a href={"/premium/"+series.id}>Full series stats ↗</a></section>;
}
