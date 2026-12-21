import { pageMetadata } from "@/lib/site-discovery";
import { CalendarGrid } from "@/components/calendar-grid";
import { getMatches } from "@/lib/matches";

import { connection } from "next/server";

export const metadata = pageMetadata("/valorant/calendar");

export default async function ValorantCalendarPage() {
  await connection();
  const { matches } = await getMatches("valorant");
  return <CalendarGrid matches={matches.filter(m=>m.status !== "finished")} generatedAt={new Date().toISOString()} game="valorant" />;
}
