import type { MatchFeed, MatchStatus } from "@/lib/matches";
import { selectMatchFeed } from "@/lib/board-feed";
import { MatchboardClient } from "./matchboard-client";

export function Matchboard({view = "all", ...feed}:MatchFeed & {view?:MatchStatus | "all"}) {
  const initial = selectMatchFeed(feed, view === "finished" ? "full" : "board");
  return <MatchboardClient {...initial} view={view}/>;
}
