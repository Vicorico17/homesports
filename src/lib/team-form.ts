export type SeriesRow = { id:number; time:string; scores: {id?:number;score?:number}[] };

export function teamForm(rows:SeriesRow[], team:number) {
  const games = [];
  const seen = new Set<number>();
  for (const row of rows) {
    if (seen.has(row.id) || row.scores.length !== 2 || !Number.isFinite(Date.parse(row.time))) continue;
    const us = row.scores.find(r=>r.id===team)?.score;
    const them = row.scores.find(r=>r.id!=null && r.id!==team)?.score;
    if (us == null || them == null || !Number.isSafeInteger(us) || !Number.isSafeInteger(them) || us<0 || them<0 || us===them) continue;
    seen.add(row.id);
    games.push({id:row.id,time:Date.parse(row.time),us,them});
  }
  return games.sort((a,b)=>b.time-a.time).slice(0,10);
}
