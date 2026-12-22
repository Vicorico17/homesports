import { verifiedHistoricalSeries } from "./grid-history.ts";
import type { FinalFeed } from "./worlds-final.ts";

// Only return fields safe to display before the visitor chooses to see the result.
export function gridFeature(id: string, feed: FinalFeed) {
  const record = verifiedHistoricalSeries(id, feed);
  if (!record || !feed.state) return null;
  const games = feed.state.games.filter(game => game.finished);
  const players = games.flatMap(game => game.teams.flatMap(team => team.players));
  const labels = [];
  if (games.some(game => game.seconds != null)) labels.push("Game clocks");
  if (players.some(player => player.champion?.trim())) labels.push("Champion picks");
  if (players.some(player => [player.kills, player.deaths, player.assists, player.netWorth, player.damage, player.vision].some(value => value != null))) labels.push("Player stats");
  return { ...record, labels };
}
