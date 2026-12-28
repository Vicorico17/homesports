"use client";

import "./board-filters.css";
import {QuickPicks,usePicks} from "./quick-picks";
import { orderedResults } from "@/lib/dashboard";
import { FavoriteTeams, useFavorites } from "./favorite-teams";
import { followsMatch } from "@/lib/favorite-fixtures";
import { followedTeamKey } from "@/lib/game";
import { Spotlight } from "./spotlight";
import { MatchStreamLinks } from "@/components/match-stream-links";

import { startsIn, timeLabel, updatedTimeLabel } from "@/lib/matchboard-time";
import { visibleFeed, scheduleLabel, liveEmptyLabel, mergeMatchFeed, shouldPollMatchFeed } from "@/lib/client-match-feed";
import { startClientPolling } from "@/lib/client-polling";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MatchFeed, MatchStatus } from "@/lib/matches";
import { track } from "@vercel/analytics";
import Link from "next/link";
import { LiveBadge } from "@/components/live-badge";
import { MatchPreviewLink } from "@/components/match-preview-link";
import { gameName, gamePath } from "@/lib/game";

type BoardView = MatchStatus | "all";
const tabs: { label: string; status: BoardView }[] = [
  { label: "All matches", status: "all" },
  { label: "Live", status: "running" },
  { label: "Upcoming", status: "upcoming" },
];
const popularLeagues = ["LCK", "LPL", "LEC", "LCS", "LFL", "Prime League 1st Division"];

function StarRating({ value }: { value: number }) {
  return <span className={`stars stars-${value}`} aria-label={`${value} out of 5 importance stars`}>{"★".repeat(value)}<i>{"★".repeat(5 - value)}</i></span>;
}

export function MatchboardClient({ matches: initialMatches, demo, source, sourceStatus, updatedAt, freshUntil, game, view = "all" }: MatchFeed & { view?: MatchStatus | "all" }) {
  const prefix = gamePath(game);
  const [now, setNow] = useState<number | null>(null);
  const localTime = now !== null;
  useEffect(() => {
    const updateClock = () => setNow(Date.now());
    const initial = window.setTimeout(updateClock, 0);
    const onVisible = () => { if (!document.hidden) updateClock(); };
    const interval = window.setInterval(onVisible, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  const [snapshot, setFeed] = useState<MatchFeed>({ matches: initialMatches, demo, source, sourceStatus, updatedAt, freshUntil, game });
  const feed = useMemo(()=>visibleFeed(snapshot,now),[snapshot,now]);
  const [checked, setChecked] = useState<string>();
  const matches = useMemo(()=>view === "finished" ? [...orderedResults(feed.matches), ...feed.matches.filter(m=>m.status!=="finished")] : feed.matches,[feed.matches,view]);
  const [tab, setTab] = useState<BoardView>(view);
  const [minimum, setMinimum] = useState(1);
  const [league, setLeague] = useState("all");
  const [query, setQuery] = useState("");
  const [showMoreLeagues, setShowMoreLeagues] = useState(false);
  const leagues = useMemo(() => [...new Set(matches.filter(m=>tab === "all" ? m.status !== "finished" : m.status === tab).map((match) => match.league))].sort((a, b) => a.localeCompare(b)), [matches,tab]);
  const liveLeagues = useMemo(() => new Set(matches.filter((match) => match.status === "running").map((match) => match.league)), [matches]);
  const priorityLeagues = useMemo(() => (game === "valorant" ? ["VCT", "VCT Americas", "VCT EMEA", "VCT Pacific", "VCT China", "Valorant Champions Tour"] : popularLeagues).filter((name) => leagues.includes(name)), [leagues, game]);
  const otherLeagues = useMemo(() => leagues.filter((name) => !priorityLeagues.includes(name)), [leagues, priorityLeagues]);
  const activeView = tab;
  const favorites = useFavorites(game);
  const [following, setFollowing] = useState(false);
  const only = following && !!favorites.ids.length && !feed.demo;
  if (following && !only) setFollowing(false);
  const list = useMemo(() => matches.filter((match) => (!only || followsMatch(match, game, favorites.keys)) && (activeView === "all" ? match.status !== "finished" : match.status === activeView) && (league === "all" || match.league === league) && match.importance >= minimum && (!query.trim() || [match.name, match.league, match.tournament, match.serie, ...match.opponents.map(team => team.name)].some(value => value.toLowerCase().includes(query.trim().toLowerCase())))), [matches, activeView, league, minimum, query, only, game, favorites.keys]);
  const [limit, setLimit] = useState(12);
  const boardMatches = list.slice(0,limit);
  const picks=usePicks(game,boardMatches,!feed.demo && feed.sourceStatus==="healthy",now);
  const days=new Map<string,typeof boardMatches>();
  const formatDay=new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"short",year:"numeric",timeZone:localTime?undefined:"UTC"});
  for(const match of boardMatches){
    const date=Date.parse(match.beginAt||match.scheduledAt||"");
    const day=match.status==="running"?"Live now":Number.isFinite(date)?formatDay.format(date)+(localTime?"":" UTC"):"Date to be confirmed";
    if(!days.has(day))days.set(day,[]);
    days.get(day)!.push(match);
  }
  const [restored,setRestored] = useState(false);
  const [announcement,setAnnouncement] = useState("");
  const focusIndex = useRef<number | null>(null);
  const previousFilters = useRef("");
  const filterKey = game + "/" + view;
  useEffect(() => {
    // Keep filters attached to this history entry, never to a shared URL.
    const saved = window.history.state?.homeSportsFilters;
    const frame = requestAnimationFrame(() => {
      if (saved?.key === filterKey) {
        setTab(saved.tab);
        setQuery(saved.query);
        setMinimum(saved.minimum);
        setLeague(saved.league);
        setShowMoreLeagues(saved.showMoreLeagues);
        setLimit(saved.limit);
        setFollowing(saved.following);
      }
      setRestored(true);
    });
    return () => cancelAnimationFrame(frame);
  },[filterKey]);
  useEffect(()=>{
    if (!restored) return;
    const filters = { key:filterKey, tab, query, minimum, league, showMoreLeagues, limit, following:only };
    window.history.replaceState({...window.history.state,homeSportsFilters:filters},"");
  },[restored,filterKey,tab,query,minimum,league,showMoreLeagues,limit,only]);
  useEffect(()=>{
    if (!restored) return;
    const key = JSON.stringify([tab,query,minimum,league,only,limit]);
    const previous = previousFilters.current;
    previousFilters.current = key;
    if (focusIndex.current !== null) {
      document.querySelectorAll<HTMLElement>(".board article.match")[focusIndex.current]?.focus();
      focusIndex.current = null;
    }
    if (!previous || previous === key) return;
    const timer = setTimeout(()=>setAnnouncement("Showing "+Math.min(limit,list.length)+" of "+list.length+" matches"),300);
    return ()=>clearTimeout(timer);
  },[restored,tab,query,minimum,league,only,limit,list.length]);
  function resetFilters(next:BoardView) {
    setFollowing(false); setTab(next); setLeague("all"); setMinimum(1); setQuery("");
    setShowMoreLeagues(false); setLimit(12);
  }
  const [scoresHidden, setScoresHidden] = useState(true);
  useEffect(() => {
    if (!shouldPollMatchFeed(sourceStatus)) return;
    return startClientPolling(async (signal) => {
      try {
        const response = await fetch(`/api/matches?game=${game}${view === "finished" ? "" : "&view=board"}`, { signal });
        if (!response.ok) throw Error("Match refresh failed");
        const data: MatchFeed = await response.json();
        if (data.game !== game || !Array.isArray(data.matches)) throw Error("Invalid match feed");
        if (signal.aborted) return;
        setChecked(new Date().toISOString()); setNow(Date.now()); setFeed(previous => mergeMatchFeed(previous, data));
        if (data.sourceStatus !== "healthy") throw Error("Match source unavailable");
      } catch (error) {
        if (!signal.aborted) setFeed(previous => ({ ...previous, sourceStatus: "unavailable" }));
        throw error;
      }
    });
  }, [sourceStatus, game, view]);

  return <div className="shell">
    <header><Link prefetch={false} className="brand" href="/"><span>HOME</span>SPORTS</Link><p>{gameName(game)} esports, ranked by what matters.</p><nav className="game-switch" aria-label="Choose game"><Link prefetch={false} aria-current={game === "lol" ? "true" : undefined} className={game === "lol" ? "selected" : ""} href="/"><img src="/league-of-legends-logo.png" alt="" /><span>League of Legends</span></Link><Link prefetch={false} aria-current={game === "valorant" ? "true" : undefined} className={game === "valorant" ? "selected" : ""} href="/valorant"><img src="/valorant-logo.png" alt="" /><span>Valorant</span></Link></nav><nav className="site-links" aria-label="Site"><Link prefetch={false} aria-current={view!=="finished"?"page":undefined} href={prefix || "/"}>Matches</Link><Link prefetch={false} aria-current={view==="finished"?"page":undefined} href={prefix + "/results"}>Results</Link><Link prefetch={false} href="/play">Daily games</Link><Link prefetch={false} href="/preselect-twitch-extension">Preselect</Link></nav><div className="pulse" data-health={feed.sourceStatus}><b /> {scheduleLabel(feed)}</div></header>
    <nav className="match-tabs match-views" aria-label="Match views">{(view === "finished" ? [...tabs,{label:"Results", status:"finished" as const}] : tabs).map((item) => <button aria-pressed={tab === item.status} className={tab === item.status ? "selected" : ""} onClick={() => {setTab(item.status);setLeague("all");setLimit(12)}} key={item.status}>{item.label}</button>)}<Link prefetch={false} href={prefix+"/calendar"}>Calendar</Link></nav>
    {feed.demo && <aside>{feed.sourceStatus === "unavailable" ? game === "lol" ? "The live schedule source is temporarily unavailable. Clearly labelled demo matches are shown while it recovers." : "The Valorant schedule source is temporarily unavailable. No unverified matches are shown." : <>{game === "lol" ? "Demo data is shown." : "No Valorant data is available."} Add <code>PANDASCORE_API_KEY</code> to load the live schedule.</>}</aside>}
    {!feed.demo && feed.sourceStatus === "unavailable" && <aside>{matches.length ? "Schedule refresh is delayed. Showing the last available matches while the source recovers." : "The schedule source is temporarily unavailable. Refresh will be retried automatically."}</aside>}
    {!only && view !== "finished" && tab === "all" && !query && minimum === 1 && league === "all" && <Spotlight picks={picks} feed={feed} now={now}/>}
    {!feed.demo && <FavoriteTeams feed={feed} favorites={favorites} only={only} onFilter={v=>{setFollowing(v);setLimit(12);setLeague("all");setQuery("");setMinimum(1);}}/>}
    <div className="filter-announcement" role="status" aria-atomic="true">{announcement}</div>
    <div className="mobile-filter-bar">
      <button onClick={()=>{document.querySelector(".filters")?.scrollIntoView();document.getElementById("board-search")?.focus({preventScroll:true})}}>Search & filters</button>
      <span>{list.length} matches</span>
      <button onClick={()=>resetFilters(view)}>Reset</button>
    </div>
    <nav className="filters" aria-label="Match filters"><div className="filter-left"><div className="league-filter"><span>LEAGUES</span><div className="league-chips"><button aria-pressed={league === "all"} className={league === "all" ? "league-chip selected" : "league-chip"} onClick={() => {setLeague("all");setLimit(12)}}>All{liveLeagues.size ? <i>{liveLeagues.size} live</i> : null}</button>{priorityLeagues.map((name) => <button aria-pressed={league === name} className={league === name ? "league-chip selected" : "league-chip"} onClick={() => {setLeague(name);setLimit(12)}} key={name}>{liveLeagues.has(name) && <b className="live-dot" />}{name}</button>)}{otherLeagues.filter(name=>showMoreLeagues || name===league).map((name) => <button aria-pressed={league === name} className={league === name ? "league-chip selected" : "league-chip"} onClick={() => {setLeague(name);setLimit(12)}} key={name}>{liveLeagues.has(name) && <b className="live-dot" />}{name}</button>)}{otherLeagues.length > 0 && <button className="more-leagues" aria-expanded={showMoreLeagues} onClick={() => setShowMoreLeagues((shown) => !shown)}>{showMoreLeagues ? "Fewer leagues −" : `More leagues +${otherLeagues.length}`}</button>}</div></div></div><div className="filter-right"><label className="match-search">SEARCH MATCHES <input id="board-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Team or competition" /></label><label className="importance-filter">MIN. IMPORTANCE <select value={minimum} onChange={(event) => setMinimum(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((star) => <option key={star} value={star}>{star} ★</option>)}</select></label><button className="reset-board" onClick={()=>resetFilters(view)}>Reset filters</button></div></nav>
    <section className="board">{tab === "finished" && <button className="score-toggle" onClick={()=>setScoresHidden(!scoresHidden)}>{scoresHidden ? "Show scores" : "Hide scores"}</button>}{tab === "finished" && game === "lol" && <Link className="history-link" prefetch={false} href="/premium/results">Enhanced GRID results ↗</Link>}<div className="board-heading"><h2>{activeView === "running" ? "Live now" : activeView === "upcoming" ? "Upcoming matches" : activeView === "finished" ? "Recent results" : "The match board"}</h2><small>{list.length} matches · {checked ? "Checked " + updatedTimeLabel(checked,localTime) : "Snapshot " + updatedTimeLabel(feed.updatedAt,localTime)}</small></div>{boardMatches.length ? <div>{[...days].map(([day,fixtures])=><section className="fixture-day" key={day}><h3>{day}</h3><div className="cards">{fixtures.map((match) => <article tabIndex={-1} aria-label={match.name || match.league} className={`match ${!feed.demo ? "match-preview-card" : ""} ${match.status}`} key={match.id}>{!feed.demo && <MatchStreamLinks streams={match.streams} status={match.status} matchId={match.id} matchName={match.name} league={match.league} />}<div className="meta"><span className="status">{match.status === "running" ? <LiveBadge /> : match.status === "finished" && !match.beginAt ? (match.scheduledAt ? "Scheduled · " + timeLabel(match.scheduledAt, match.status, localTime) : "Completed") : timeLabel(match.beginAt, match.status, localTime)}</span><span><a className="league-link" onClick={() => track("Competition Opened", { competition: match.league, level: "season" })} href={match.serieId ? `${prefix}/competition/series/${match.serieId}` : `${prefix}/competition/${match.tournamentId}`}>{match.league}</a> · BO{match.bestOf}</span></div><div className="teams">{!match.opponents.length && <p>Teams to be confirmed</p>}{match.opponents.slice(0, 2).map((team) => <div className="team" key={team.name}>{team.imageUrl ? <img loading="lazy" src={team.imageUrl} alt="" /> : <span className="crest">{team.name.slice(0, 1)}</span>}<a className="team-name-link" onClick={() => track("Team Opened", { team: team.name, teamId: team.id ?? "unknown" })} href={team.id != null ? `${prefix}/teams/${team.id}` : undefined}>{team.name}</a>{!feed.demo && team.id != null && <button className="save-team" type="button" aria-label={"Follow "+team.name} aria-pressed={favorites.keys.has(followedTeamKey(game, team.id))} onClick={()=>favorites.toggle(team.id!)}>{favorites.keys.has(followedTeamKey(game, team.id)) ? "♥" : "♡"}</button>}{match.status !== "upcoming" && <strong>{match.status === "finished" && scoresHidden ? "•" : team.score ?? "—"}</strong>}</div>)}{match.status === "upcoming" && <div className="start-countdown">STARTS IN <b>{startsIn(match.beginAt, now)}</b></div>}</div><footer>{!feed.demo && <MatchPreviewLink id={match.id} name={match.name} game={game} />}<span><StarRating value={match.importance} /> </span></footer>{(match.status === "upcoming" || match.status === "running") && match.opponents.length === 2 && match.odds?.[0] && <div className="odds-row"><span><small>{match.opponents[0].name}</small><b>{match.odds[0].home?.toFixed(2) ?? "—"}</b></span><span><small>{match.opponents[1].name}</small><b>{match.odds[0].away?.toFixed(2) ?? "—"}</b></span></div>}<QuickPicks state={picks} match={match}/></article>)}</div></section>)}</div> : <div className="empty">{activeView === "running" && !liveLeagues.size ? liveEmptyLabel(feed,now) : "No matches meet this filter."} <button onClick={()=>{resetFilters("all");}}>Show all matches →</button></div>}
      {list.length > limit && <button className="more-matches" onClick={()=>{focusIndex.current=boardMatches.length;setLimit(limit+12)}}>Show {Math.min(12,list.length-limit)} more · {list.length-limit} remaining ↓</button>}</section>
  </div>;
}
