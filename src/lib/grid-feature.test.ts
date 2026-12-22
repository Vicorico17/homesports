import test from "node:test";
import assert from "node:assert/strict";
import { gridFeature } from "./grid-feature.ts";
import { normalizeFinalState } from "./worlds-final.ts";

test("GRID cards describe only verified coverage and omit results", () => {
  const state = normalizeFinalState({ id: "3012986", valid: true, finished: true, teams: [{ id: "a", name: "Gen.G Esports", score: 3 }, { id: "b", name: "BILIBILI GAMING", score: 1 }] })!;
  const feed = { state, status: "ready" as const, fetchedAt: null };
  assert.deepEqual(gridFeature(state.id,feed)?.labels,[]);
  assert.equal(gridFeature(state.id,{...feed,status:"unavailable"}),null);
  const team = { ...state.teams[0], players:[{id:"1",name:"Hidden player",champion:"Ahri",kills:0}] };
  state.games.push({id:"game", number:1, finished:true, started:true, seconds:1200, teams:[team]});
  const result = gridFeature(state.id,feed);
  assert.deepEqual(result?.labels,["Game clocks","Champion picks","Player stats"]);
  assert.doesNotMatch(JSON.stringify(result),/score|Ahri|Hidden player|kills|1200/);
});
