import { isMatchGame, type FormMatch } from "./match-preview.ts";
import type { Game } from "./game.ts";

export type Meeting = { id: number; end: string; league: string; left: number; right: number };

export function priorMeetings(rows: FormMatch[], teamIds: number[], game: Game, cutoff: number, current: number): Meeting[] {
  const [a,b] = teamIds;
  if (teamIds.length !== 2 || a === b || teamIds.some(id => !Number.isSafeInteger(id) || id < 1) || !Number.isFinite(cutoff)) return [];
  const found = new Map<number, Meeting>();
  const disputed = new Set<number>();
  for (const row of rows) {
    if (!row || !Number.isSafeInteger(row.id) || row.id <= 0 || row.id === current || row.status !== "finished" || !isMatchGame(row, game)) continue;
    const end = Date.parse(row.end_at ?? "");
    if (!Number.isFinite(end) || end >= cutoff) continue;
    if (!Array.isArray(row.opponents) || row.opponents.length !== 2 || !Array.isArray(row.results) || row.results.length !== 2) continue;
    if (!teamIds.every(id => row.opponents!.some(item => item?.opponent?.id === id))) continue;
    const [left,right] = teamIds.map(id => row.results!.find(r => r?.team_id === id)?.score);
    if (left == null || right == null || !Number.isSafeInteger(left) || !Number.isSafeInteger(right) || left < 0 || right < 0 || left === right) continue;
    const previous = found.get(row.id);
    if (previous && (previous.left !== left || previous.right !== right)) disputed.add(row.id);
    found.set(row.id, {id:row.id, end:new Date(end).toISOString(), league:row.league?.name || "Series", left, right});
  }
  return [...found.values()].filter(r => !disputed.has(r.id)).sort((x,y) => y.end.localeCompare(x.end)).slice(0,5);
}
