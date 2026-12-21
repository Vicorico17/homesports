import type { Match } from "./matches";

export function orderedResults(matches: Match[]) {
  const date = (m:Match) => Date.parse(m.beginAt || m.scheduledAt || "") || 0;
  return matches.filter(m => m.status === "finished" && m.opponents.length === 2)
    .sort((a,b) => date(b) - date(a));
}

export function recentResults(matches: Match[]) {
  return orderedResults(matches).slice(0,3);
}

export function spotlight(matches: Match[]) {
  const fixtures = matches.filter(m => m.status !== "finished" && m.opponents.length === 2);
  const live = fixtures.filter(m => m.status === "running");
  if (live.length) return live.sort((a,b) => b.importance - a.importance)[0];
  return fixtures.filter(m => Number.isFinite(Date.parse(m.beginAt)))
    .sort((a,b) => Date.parse(a.beginAt) - Date.parse(b.beginAt) || b.importance - a.importance)[0];
}

export function scheduleMonths(matches: Match[], local: boolean) {
  const monthId = (d: Date) => local ? d.getFullYear()*12+d.getMonth() : d.getUTCFullYear()*12+d.getUTCMonth();
  return [...new Set(matches.filter(m => m.status !== "finished" && Number.isFinite(Date.parse(m.beginAt)))
    .map(m => monthId(new Date(m.beginAt))))].sort((a,b) => a-b);
}
