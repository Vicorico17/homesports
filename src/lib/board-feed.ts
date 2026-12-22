import { recentResults } from "./dashboard.ts";
import type { MatchFeed } from "./matches";

/** Project after retrieving the shared feed. Never trim the cached source in place. */
export function selectMatchFeed(feed: MatchFeed, view?: string | null): MatchFeed {
  if (view !== "board") return feed;
  return {
    ...feed,
    matches: [
      ...feed.matches.filter(match => match.status !== "finished"),
      ...recentResults(feed.matches),
    ],
  };
}
