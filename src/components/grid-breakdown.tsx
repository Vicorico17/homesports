import { matchSnapshot } from "@/lib/match-snapshot";
import type { Match } from "@/lib/matches";
import type { Game } from "@/lib/game";
import { GameLabel, GameStats } from "./game-stats";

export async function GridBreakdown({match,game}:{match:Match;game:Game}) {
  const state=await matchSnapshot(game,match.opponents.map(t=>t.name),match.scheduledAt || match.beginAt);
  const games=state?.games.filter(g=>g.started || g.finished);
  if (!state || !games?.length) return null;
  return <details className="grid-breakdown">
    <summary>Show game stats · Reveals results</summary>
    <p>GRID snapshot{state.updatedAt && " · "+new Date(state.updatedAt).toUTCString()}</p>
    {games.map((g,i)=><details key={g.id} open={i===0}>
      <summary><GameLabel game={g}/></summary>
      <GameStats game={g}/>
    </details>)}
    <a href={"/premium/"+state.id}>Full GRID snapshot →</a>
  </details>;
}
