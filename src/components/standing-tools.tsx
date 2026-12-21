"use client";
import { Children, useState, type ReactNode } from "react";
import "./competition-tools.css";

export function StandingTools({names,children}:{names:(string|undefined)[];children:ReactNode}){
  const [query,setQuery]=useState("");
  const [alpha,setAlpha]=useState(false);
  const [head,...rows]=Children.toArray(children);
  const entries=rows.map((row,i)=>({row,name:names[i]??""})).filter(({name})=>name.toLowerCase().includes(query.trim().toLowerCase()));
  if(alpha)entries.sort((a,b)=>a.name.localeCompare(b.name));
  return <>
    <div className="competition-tools">
      <input type="search" aria-label="Find a team in standings" placeholder="Find a team" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button aria-pressed={alpha} onClick={()=>setAlpha(!alpha)}>{alpha?"Restore rank order":"Sort A–Z"}</button>
      <small aria-live="polite">{entries.length} of {rows.length} teams</small>
    </div>
    <div className="standings">{head}{entries.map(entry=>entry.row)}</div>
    {!entries.length && <p>No matching teams. <button onClick={()=>setQuery("")}>Clear search</button></p>}
  </>;
}
