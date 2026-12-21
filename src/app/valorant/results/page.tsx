import { pageMetadata } from "@/lib/site-discovery";
import { Matchboard } from "@/components/matchboard";
import { getMatches } from "@/lib/matches";

import { connection } from "next/server";

export const metadata = pageMetadata("/valorant/results");

export default async function ValorantResultsPage() {
  await connection();
  return <main><Matchboard {...await getMatches("valorant")} view="finished" /></main>;
}
