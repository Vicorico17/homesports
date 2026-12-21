import { followedTeamKey, type Game } from "./game.ts";
import type { Match } from "./matches";

export function followsMatch(match: Match, game: Game, keys: Set<string>) {
  return match.opponents.some(team => team.id != null && keys.has(followedTeamKey(game, team.id)));
}

export function remindersDue(matches: Match[], game: Game, keys: Set<string>, now: number) {
  return matches.filter(match => {
    const delay = Date.parse(match.beginAt) - now;
    return match.status === "upcoming" && delay > 0 && delay <= 600_000 && followsMatch(match, game, keys);
  });
}
