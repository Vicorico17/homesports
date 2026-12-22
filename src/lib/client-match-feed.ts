import type { MatchFeed } from "./matches";
import { startsIn } from "./matchboard-time.ts";

export function visibleFeed(feed: MatchFeed, now: number | null): MatchFeed {
  if (now === null || feed.demo || feed.sourceStatus !== "healthy") return feed;
  const expires = feed.freshUntil ? Date.parse(feed.freshUntil) : Date.parse(feed.updatedAt) + 180_000;
  return Number.isFinite(expires) && now <= expires ? feed : {...feed, sourceStatus:"unavailable"};
}

export function scheduleLabel(feed: MatchFeed) {
  if (feed.demo) return "Demo schedule";
  if (feed.sourceStatus !== "healthy") return "Updates delayed";
  const running = feed.matches.filter(m => m.status === "running").length;
  if (running) return running + (running === 1 ? " match live" : " matches live");
  return "Schedule up to date";
}

export function liveEmptyLabel(feed: MatchFeed, now: number | null) {
  if (feed.demo || feed.sourceStatus !== "healthy") return "Live status is unavailable.";
  if (now === null) return "No matches are live right now.";
  const next = feed.matches.filter(m => m.status === "upcoming" && Date.parse(m.beginAt) > now)
    .sort((a,b)=>Date.parse(a.beginAt)-Date.parse(b.beginAt))[0];
  return next ? "No live matches · Next match in " + startsIn(next.beginAt,now).toLowerCase() : "No matches are live right now.";
}

/** Keep the last displayed schedule and its label until a live refresh succeeds. */
export function mergeMatchFeed(previous: MatchFeed, next: MatchFeed): MatchFeed {
  return next.sourceStatus === "healthy" || (!next.demo && next.matches.length > 0 && (previous.demo || previous.matches.length === 0))
    ? next
    : { ...previous, sourceStatus: next.sourceStatus };
}

export function shouldPollMatchFeed(status: MatchFeed["sourceStatus"]): boolean {
  return status !== "not-configured";
}
