import { pageMetadata } from "@/lib/site-discovery";
import { getMatches } from "@/lib/matches";
import { CalendarGrid } from "@/components/calendar-grid";

import { connection } from "next/server";

export const metadata = pageMetadata("/calendar");

export default async function CalendarPage() {
  await connection();
  const { matches } = await getMatches();
  return <CalendarGrid matches={matches.filter(m=>m.status !== "finished")} generatedAt={new Date().toISOString()} />;
}
