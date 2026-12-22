import assert from "node:assert/strict";
import test from "node:test";
import { selectMatchFeed } from "./board-feed.ts";
import type { Match, MatchFeed } from "./matches";

function fixture(id: number, status: Match["status"]): Match {
  return { id, status, beginAt: new Date(Date.UTC(2026, 9, id)).toISOString(),
    opponents: [{ name: "Blue" }, { name: "Red" }] } as Match;
}

const feed: MatchFeed = {
  game: "lol", demo: false, source: "PandaScore", sourceStatus: "healthy",
  updatedAt: "2026-10-05T15:00:00Z", freshUntil: "2026-10-05T15:03:00Z",
  matches: [fixture(5, "running"), fixture(6, "upcoming"),
    ...[1, 3, 2, 4].map(id => fixture(id, "finished"))],
};

test("board refresh keeps every active match, three latest results and freshness metadata", () => {
  const board = selectMatchFeed(feed, "board");
  assert.deepEqual(board.matches.map(m => m.id), [5, 6, 4, 3, 2]);
  assert.deepEqual({ ...board, matches: feed.matches }, feed);
  assert.deepEqual(feed.matches.map(m => m.id), [5, 6, 1, 3, 2, 4]);
  for (const view of [undefined, null, "full", "unknown"]) assert.equal(selectMatchFeed(feed, view), feed);
});

test("a completed live match moves to the recap without removing upcoming placeholders", () => {
  const next: MatchFeed = { ...feed, game: "valorant", sourceStatus: "unavailable",
    matches: [fixture(5, "finished"), { ...fixture(6, "upcoming"), opponents: [] }, ...feed.matches.slice(2)] };
  const board = selectMatchFeed(next, "board");
  assert.deepEqual(board.matches.map(m => m.id), [6, 5, 4, 3]);
  assert.equal(board.game, "valorant");
  assert.equal(board.sourceStatus, "unavailable");
});
