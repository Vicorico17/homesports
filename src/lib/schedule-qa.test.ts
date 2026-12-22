import assert from "node:assert/strict";
import test from "node:test";
import { mergeMatchFeed } from "./client-match-feed.ts";
import { scheduleMonths } from "./dashboard.ts";
import { markStaleFeed } from "./match-feed-loader.ts";
import type { Match, MatchFeed } from "./matches.ts";

const fixture = { id: 32, status: "upcoming", beginAt: "2027-01-01T00:15:00Z" } as Match;
const january = 2027 * 12;

test("calendar keeps server months in UTC and moves local fixtures across New Year", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    assert.deepEqual(scheduleMonths([fixture], false), [january]);
    assert.deepEqual(scheduleMonths([fixture], true), [january - 1]);
    process.env.TZ = "Asia/Tokyo";
    const lateDecember = { ...fixture, beginAt: "2026-12-31T23:45:00Z" };
    assert.deepEqual(scheduleMonths([lateDecember, fixture], false), [january - 1, january]);
    assert.deepEqual(scheduleMonths([lateDecember, fixture], true), [january]);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("a stale refresh cannot erase a scheduled month, but confirmed completion clears it", () => {
  const feed: MatchFeed = {
    game: "valorant", demo: false, source: "PandaScore", sourceStatus: "healthy",
    updatedAt: "2026-12-31T22:30:00Z", freshUntil: "2026-12-31T22:31:00Z", matches: [fixture],
  };
  const stale = markStaleFeed({ ...feed, matches: [] }, Date.parse(feed.freshUntil!) + 1);
  const retained = mergeMatchFeed(feed, stale);
  assert.equal(retained.sourceStatus, "unavailable");
  assert.deepEqual(scheduleMonths(retained.matches, false), [january]);
  const recovered = mergeMatchFeed(retained, {
    ...feed, updatedAt: "2027-01-01T02:00:00Z", freshUntil: "2027-01-01T02:01:00Z",
    matches: [{ ...fixture, status: "finished" }],
  });
  assert.equal(recovered.sourceStatus, "healthy");
  assert.deepEqual(scheduleMonths(recovered.matches, false), []);
});
