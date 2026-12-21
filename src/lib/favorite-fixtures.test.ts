import test from "node:test";
import assert from "node:assert/strict";
import { followsMatch, remindersDue } from "./favorite-fixtures.ts";
import type { Match } from "./matches";

const now = Date.parse("2027-01-15T12:00:00Z");
const match = { id: 8, status: "upcoming", opponents: [{id: 42, name: "A"}], beginAt: new Date(now + 600000).toISOString() } as Match;
test("following isolates shared team identifiers between games", () => {
  assert.ok(followsMatch(match, "lol", new Set(["42"])));
  assert.ok(!followsMatch(match, "valorant", new Set(["42"])));
  assert.ok(followsMatch(match, "valorant", new Set(["valorant:42"])));
});
test("reminders include only scheduled, followed games within ten minutes", () => {
  const keys = new Set(["42"]);
  assert.deepEqual(remindersDue([match, {...match,status:"running"}, {...match,beginAt:""}], "lol", keys, now),[match]);
  for(const time of [now-1,now+600000]) assert.deepEqual(remindersDue([match],"lol",keys,time),[]);
  assert.deepEqual(remindersDue([match],"lol",new Set(),now),[]);
});
