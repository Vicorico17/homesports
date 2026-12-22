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

test("either opponent can trigger a reminder and following both emits one match", () => {
  const series = {...match, opponents: [{id: 21, name: "B"}, ...match.opponents]};
  for (const keys of [["valorant:42"], ["valorant:21"], ["valorant:42", "valorant:21"]]) {
    assert.deepEqual(remindersDue([series], "valorant", new Set(keys), now), [series]);
    assert.deepEqual(remindersDue([series], "lol", new Set(keys), now), []);
  }
});

test("unknown opponents, malformed dates and completed series cannot trigger reminders", () => {
  const keys = new Set(["42", "undefined"]);
  const invalid: Match[] = [
    {...match, opponents: []},
    {...match, opponents: [{name:"A"}]},
    {...match, beginAt: "TBD"},
    {...match, status: "finished"},
    {...match, beginAt: new Date(now - 1).toISOString()},
  ];
  assert.deepEqual(remindersDue(invalid, "lol", keys, now), []);
});

test("time offsets resolve to the same instant and a delay moves a match out of the window", () => {
  const keys = new Set(["42"]);
  const scheduled = {...match, beginAt: "2027-01-15T14:10:00+02:00"};
  const delayed = {...scheduled, beginAt: "2027-01-15T14:30:00+02:00"};
  assert.deepEqual(remindersDue([scheduled], "lol", keys, now + 599_999), [scheduled]);
  assert.deepEqual(remindersDue([delayed], "lol", keys, now), []);
  assert.deepEqual(remindersDue([delayed], "lol", keys, now + 1_200_000), [delayed]);
});
