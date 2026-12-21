import type { Match } from "./matches";

export type Fixture = {match:number; a:number; b:number; home:string; away:string; kickoff:number; league:string; images:(string|null)[]};
export type Board = {
  alias:string|null;
  mine: {match:number; team:number; a:number; home:string; away:string; kickoff:number; outcome:"pending"|"correct"|"missed"|"void"}[];
  totals: {match:number;team:number;n:number}[];
  leaders: {alias:string;points:number;played:number}[];
};

export function eligible(match: Match, now: number): Fixture | null {
  const [a,b] = match.opponents;
  const kickoff = Date.parse(match.beginAt || match.scheduledAt || "");
  if (!Number.isSafeInteger(match.id) || match.id <= 0 || match.status !== "upcoming" || match.opponents.length !== 2 || !a?.id || !b?.id ||
    a.id <= 0 || b.id <= 0 || a.id === b.id || !Number.isSafeInteger(a.id) || !Number.isSafeInteger(b.id) ||
    !a.name?.trim() || !b.name?.trim() || [a.name,b.name].some(n=>/^TBD$/i.test(n.trim())) ||
    !Number.isFinite(kickoff) || kickoff <= now) return null;
  return {match:match.id,a:a.id,b:b.id,home:a.name,away:b.name,kickoff,league:match.league,images:[a.imageUrl ?? null,b.imageUrl ?? null]};
}
