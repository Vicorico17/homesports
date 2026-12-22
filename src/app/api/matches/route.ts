export const preferredRegion = "iad1";

import { getMatches } from "@/lib/matches";
import { selectMatchFeed } from "@/lib/board-feed";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const game = params.get("game") === "valorant" ? "valorant" : "lol";
  return Response.json(selectMatchFeed(await getMatches(game), params.get("view")), {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" }
  });
}
