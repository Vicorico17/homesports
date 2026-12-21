import type { MatchFeed, MatchStatus } from "@/lib/matches";
import { recentResults } from "@/lib/dashboard";
import { MatchboardClient } from "./matchboard-client";

export function Matchboard({view = "all", ...feed}:MatchFeed & {view?:MatchStatus | "all"}) {
  const matches = view === "finished" ? feed.matches : [
    ...feed.matches.filter(m => m.status !== "finished"),
    ...recentResults(feed.matches)
  ];
  return <MatchboardClient {...feed} matches={matches} view={view}/>;
}
