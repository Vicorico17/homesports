"use client";

import Link from "next/link";
import { LiveBadge } from "@/components/live-badge";
import { MatchStreamLinks } from "@/components/match-stream-links";
import { scheduleMonths } from "@/lib/dashboard";
import { useState, useSyncExternalStore } from "react";
import type { Match } from "@/lib/matches";
import { type Game, gamePath } from "@/lib/game";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function CalendarGrid({ matches, generatedAt, game = "lol" }: { matches: Match[]; generatedAt: string; game?: Game }) {
  const prefix = gamePath(game);
  const local = useSyncExternalStore(subscribe, clientReady, serverReady);
  const now = local ? new Date() : new Date(generatedAt);
  const months = scheduleMonths(matches,local);
  const current = local ? now.getFullYear()*12+now.getMonth() : now.getUTCFullYear()*12+now.getUTCMonth();
  const [choice, choose] = useState<number | null>(null);
  const selected = choice ?? months.find(id=>id>=current) ?? current;
  const year = Math.floor(selected/12);
  const month = selected%12;
  const today = selected !== current ? -1 : local ? now.getDate() : now.getUTCDate();
  const first = local ? new Date(year, month, 1) : new Date(Date.UTC(year, month, 1));
  const days = local ? new Date(year, month + 1, 0).getDate() : new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const offset = ((local ? first.getDay() : first.getUTCDay()) + 6) % 7;
  const cells = Array.from({ length: offset + days }, (_, index) => index < offset ? null : index - offset + 1);
  const formatOptions: Intl.DateTimeFormatOptions = local ? { hour: "2-digit", minute: "2-digit" } : { hour: "2-digit", minute: "2-digit", timeZone: "UTC" };
  const timeFormat = new Intl.DateTimeFormat(local ? undefined : "en-US", formatOptions);
  const dayFormat = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
  const fixtures = new Map<number, Match[]>();
  let count = 0;
  for (const match of matches) {
    if (match.status === "finished" || !match.beginAt || !Number.isFinite(Date.parse(match.beginAt))) continue;
    const date = new Date(match.beginAt);
    if ((local ? date.getFullYear() : date.getUTCFullYear()) !== year || (local ? date.getMonth() : date.getUTCMonth()) !== month) continue;
    const day = local ? date.getDate() : date.getUTCDate();
    if (!fixtures.has(day)) fixtures.set(day, []);
    fixtures.get(day)?.push(match);
    count++;
  }
  return <main className="calendar-page">
    <header><Link href={prefix || "/"}>← {game === "valorant" ? "Valorant" : "LoL"} match board</Link><span>HOME<span>SPORTS</span> SCHEDULE</span></header>
    <nav className="match-tabs match-views" aria-label="Match views"><Link href={prefix||"/"}>All matches</Link><Link href={prefix+"/live"}>Live</Link><Link className="selected" aria-current="page" href={prefix+"/calendar"}>Calendar</Link></nav>
    <h1>{new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: local ? undefined : "UTC" }).format(first)}</h1>
    <nav className="month-list" aria-label="Schedule months">{[...new Set([current,...months])].sort((a,b)=>a-b).map(id=><button key={id} className={selected === id ? "selected" : ""} aria-pressed={selected === id} onClick={()=>choose(id)}>{new Date(Date.UTC(Math.floor(id/12),id%12,1)).toLocaleDateString("en",{month:"short",year:"numeric",timeZone:"UTC"})}</button>)}</nav>
    <p className="calendar-timezone" role="status">{count} {count === 1 ? "fixture" : "fixtures"} · {local ? Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ") : "UTC"}</p>
    {!count ? <p className="empty">No live or upcoming matches are published for this month yet.</p> : <>
      <div className="calendar-week" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => <b key={day}>{day}</b>)}</div>
      <div className="calendar-grid">{cells.map((day, index) => <section className={day === today ? "today" : ""} key={index}>{day && <>
        <h2 aria-current={day === today ? "date" : undefined}><span aria-hidden="true">{day}</span><span>{dayFormat.format(Date.UTC(year, month, day))}</span>{day === today && " · Today"}</h2>
        {fixtures.get(day)?.map(match => <article key={match.id}>
          {match.status === "running" && <LiveBadge />}
          <Link className="fixture-preview" prefetch={false} href={`/match/${match.id}?game=${game}`}>
            <time dateTime={match.beginAt}>{timeFormat.format(new Date(match.beginAt))}{!local && " UTC"}</time>
            <strong>{match.opponents.length === 2 ? match.opponents.map(team => team.name).join(" vs ") : match.name || "Teams pending"}</strong>
            <small>{match.league} · BO{match.bestOf} ↗</small>
          </Link>
          <MatchStreamLinks streams={match.streams} status={match.status} matchId={match.id} matchName={match.name} league={match.league} compact />
        </article>)}
      </>}</section>)}</div>
    </>}
  </main>;
}
