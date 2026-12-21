"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FOLLOWED_TEAMS_EVENT, FOLLOWED_TEAMS_KEY, readFollowedTeams, TeamCalendarLink } from "./follow-team-button";
import { followedTeamKey, type Game } from "@/lib/game";
import type { MatchFeed } from "@/lib/matches";
import { remindersDue } from "@/lib/favorite-fixtures";
import "./favorite-teams.css";

export function useFavorites(game: Game) {
  const [keys, setKeys] = useState(new Set<string>());
  const [error,setError] = useState("");
  useEffect(() => {
    const sync = () => setKeys(new Set(readFollowedTeams()));
    sync();
    window.addEventListener("storage",sync);
    window.addEventListener(FOLLOWED_TEAMS_EVENT,sync);
    return () => {
      window.removeEventListener("storage",sync);
      window.removeEventListener(FOLLOWED_TEAMS_EVENT,sync);
    };
  },[]);
  const ids = useMemo(() => [...keys].filter(k => game === "lol" ? /^\d+$/.test(k) : /^valorant:\d+$/.test(k)).map(k=>k.replace("valorant:","")), [keys,game]);
  function toggle(id: number | string) {
    const updated = new Set(readFollowedTeams());
    const key = followedTeamKey(game,id);
    if (updated.has(key)) updated.delete(key);
    else updated.add(key);
    try {
      localStorage.setItem(FOLLOWED_TEAMS_KEY,JSON.stringify([...updated]));
      setError("");
      window.dispatchEvent(new Event(FOLLOWED_TEAMS_EVENT));
    } catch { setError("Allow site storage to save teams in this browser."); }
  }
  return {keys, ids, toggle, error};
}

function Reminders({feed, keys}: {feed:MatchFeed; keys:Set<string>}) {
  const router = useRouter();
  const [enabled,setEnabled] = useState(false);
  const [message,setMessage] = useState("");
  const sent = useRef(new Set<string>());
  async function toggle() {
    if (enabled) {setEnabled(false);setMessage("");return;}
    try {
      if (!("Notification" in window)) throw Error();
      const permission = await Notification.requestPermission();
      if(permission !== "granted") {setMessage("Allow notifications in browser settings to receive alerts.");return;}
      setMessage("");
      setEnabled(true);
    } catch {setMessage("Notifications unavailable. Use the calendar options below.");}
  }
  useEffect(()=>{
    if(!enabled || feed.sourceStatus !== "healthy") return;
    function check() {
      for(const match of remindersDue(feed.matches, feed.game, keys, Date.now())) {
        const tag = [feed.game,match.id,match.beginAt].join(":");
        if(sent.current.has(tag)) continue;
        try {
          const note = new Notification(match.opponents.map(t=>t.name).join(" vs "), {
            body: match.league + " · Scheduled for " + new Date(match.beginAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}), tag
          });
          note.onclick = () => { window.focus(); router.push("/match/"+match.id+"?game="+feed.game); };
          sent.current.add(tag);
        } catch {setEnabled(false);setMessage("Alerts unavailable. Use the calendar instead.");break;}
      }
    }
    const timer = window.setInterval(check,30000);
    const initial = window.setTimeout(check,0);
    return () => { clearInterval(timer); clearTimeout(initial); };
  },[enabled,feed,keys,router]);
  return <div><button type="button" onClick={toggle} aria-pressed={enabled}>{enabled ? "Turn off reminders" : "Enable 10-minute reminders"}</button>
    <p>Alerts for followed teams while this page stays open. Background tabs may delay alerts.</p>
    <p role="status">{message}</p></div>;
}

export function FavoriteTeams({favorites,feed,only,onFilter}:{favorites:ReturnType<typeof useFavorites>;feed:MatchFeed;only:boolean;onFilter:(value:boolean)=>void}) {
  const names = useMemo(()=>new Map(feed.matches.flatMap(m=>m.opponents.map(t=>[String(t.id),t.name] as const))),[feed.matches]);
  const {ids,keys,toggle,error} = favorites;
  return <div className="saved-teams">
    <button type="button" disabled={!ids.length} aria-pressed={only} onClick={()=>onFilter(!only)}>♥ Following ({ids.length})</button>
    {ids.length ? <details>
      <summary>Manage teams, alerts & calendars</summary>
      <Reminders feed={feed} keys={keys}/>
      {ids.map(id=><div key={id} className="saved-team">
        <strong>{names.get(id) || "Team #"+id}</strong>
        <TeamCalendarLink game={feed.game} teamId={id}/>
        <button type="button" onClick={()=>toggle(id)}>Remove</button>
      </div>)}
      <p>Teams are saved in this browser. Calendars include scheduled matches available in the current feed.</p>
    </details> : <span>Tap ♡ next to a team to save it here.</span>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
