import { pageMetadata } from "@/lib/site-discovery";
import { Matchboard } from "@/components/matchboard";
import { getMatches } from "@/lib/matches";

import { connection } from "next/server";

export const metadata = pageMetadata("/valorant");

export default async function ValorantPage() {
  await connection();
  return <main><Matchboard {...await getMatches("valorant")} /></main>;
}
