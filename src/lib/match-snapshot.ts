import { getGridCatalog, getGridSeries } from "./grid.ts";
import { verifiedGridHistory, verifiedHistoricalSeries } from "./grid-history.ts";
import type { Game } from "./game.ts";

function pair(names:string[]) {
  return names.map(n=>n.trim().toLowerCase().replace(/\s+/g," ")).sort().join("|");
}

export async function matchSnapshot(game:Game, names:string[], scheduled:string) {
  const date=new Date(scheduled);
  if (!Number.isFinite(date.getTime()) || names.length!==2 || names.some(n=>!n.trim() || /^tbd$/i.test(n))) return null;
  const teams=pair(names);
  const history=game==="lol" && verifiedGridHistory.find(r=>r.date===date.toISOString().slice(0,10) && pair(r.teams)===teams);
  if (history) {
    const feed=await getGridSeries(history.id);
    return verifiedHistoricalSeries(history.id,feed) ? feed.state : null;
  }
  const catalog=await getGridCatalog(date);
  if (catalog.partial || catalog.status!=="ready") return null;
  const candidates=catalog.series.filter(s=>!s.isTest && pair(s.teams)===teams && Date.parse(s.scheduledAt)===date.getTime());
  if (candidates.length!==1) return null;
  const {state}=await getGridSeries(candidates[0].id);
  if (!state || pair(state.teams.map(t=>t.name))!==teams) return null;
  const code=state.titleCode?.trim().toLowerCase();
  return code && (game==="lol" ? ["lol","league of legends"] : ["val","valorant"]).includes(code) ? state : null;
}
