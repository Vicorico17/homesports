import type { Match } from "./matches";

export type Fixture = {match:number; a:number; b:number; home:string; away:string; kickoff:number; league:string; images:(string|null)[]};
export type Board = {
  deadlines: {match:number; kickoff:number; a:number; b:number; settled:number}[];
  alias:string|null;
  mine: {match:number; team:number; a:number; home:string; away:string; kickoff:number; outcome:"pending"|"correct"|"missed"|"void"}[];
  totals: {match:number;team:number;n:number}[];
  leaders: {alias:string;points:number;played:number}[];
};

export function votingWindow(f:Fixture, stored:Board["deadlines"][number] | undefined, now:number) {
  const deadline = Math.min(f.kickoff, stored?.kickoff ?? f.kickoff);
  const changed = Boolean(stored && (stored.a !== f.a || stored.b !== f.b));
  const closed = changed || Boolean(stored?.settled) || deadline <= now;
  return {deadline, changed, closed, rescheduled:deadline < f.kickoff};
}

export function pickStats(rows:Board["mine"]) {
  let current=0,best=0,played=0,wins=0;
  for(const row of [...rows].sort((a,b)=>a.kickoff-b.kickoff || a.match-b.match)){
    if(row.outcome==="pending" || row.outcome==="void")continue;
    played++;
    if(row.outcome==="correct"){wins++;current++}else current=0;
    best=Math.max(best,current);
  }
  return {current,best,played,accuracy:played?Math.round(100*wins/played):0};
}

export function voteShare(a:number,b:number) {
  if(a+b===0) return null;
  const left = Math.round(100*a/(a+b));
  return [left,100-left];
}

export function eligible(match: Match, now: number): Fixture | null {
  const [a,b] = match.opponents;
  const kickoff = Date.parse(match.beginAt || match.scheduledAt || "");
  if (!Number.isSafeInteger(match.id) || match.id <= 0 || match.status !== "upcoming" || match.opponents.length !== 2 || !a?.id || !b?.id ||
    a.id <= 0 || b.id <= 0 || a.id === b.id || !Number.isSafeInteger(a.id) || !Number.isSafeInteger(b.id) ||
    !a.name?.trim() || !b.name?.trim() || [a.name,b.name].some(n=>/^TBD$/i.test(n.trim())) ||
    !Number.isFinite(kickoff) || kickoff <= now) return null;
  return {match:match.id,a:a.id,b:b.id,home:a.name,away:b.name,kickoff,league:match.league,images:[a.imageUrl ?? null,b.imageUrl ?? null]};
}
