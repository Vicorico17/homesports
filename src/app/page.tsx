import { pageMetadata } from "@/lib/site-discovery";
import { getMatches } from "@/lib/matches";
import { Matchboard } from "@/components/matchboard";

import { connection } from "next/server";

export const metadata = pageMetadata("/");

export default async function Home() {
  await connection();
  const data = await getMatches();
  return <main><Matchboard {...data} view="all" /></main>;
}
