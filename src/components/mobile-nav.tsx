"use client";
import {usePathname,useSearchParams} from "next/navigation";
import {Suspense,useState} from "react";
import Link from "next/link";

export function MobileNav(){return <Suspense fallback={null}><Dock/></Suspense>}
function Dock(){
  const path=usePathname();
  const search=useSearchParams();
  const [open,setOpen]=useState(false);
  const val=path.startsWith("/valorant")||search.get("game")==="valorant";
  const prefix=val?"/valorant":"";
  const links=[
    ["Matches",prefix||"/","M3 5h18v14H3z M12 5v14 M3 9h4v6H3 M21 9h-4v6h4"],
    ["Live",prefix+"/live","M2 12h5l3-8 4 16 3-8h5"],
    ["Calendar",prefix+"/calendar","M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4"],
    ["Results",prefix+"/results","M4 20v-7h4v7z M10 20V4h4v16z M16 20V9h4v11z"],
    ["Picks","/predictions?game="+(val?"valorant":"lol"),"M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"]
  ];
  return <nav className="mobile-dock" aria-label="Mobile navigation" onKeyDown={e=>{if(e.key==="Escape")setOpen(false)}}>
    {links.map(([label,href,d])=><Link key={label} prefetch={false} onClick={()=>setOpen(false)} aria-current={path===href.split("?")[0]?"page":undefined} href={href}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={d}/></svg>{label}</Link>)}
    <button aria-expanded={open} onClick={()=>setOpen(!open)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>More</button>
    {open && <div onClick={()=>setOpen(false)}><Link href="/play">Daily games</Link><Link href="/preselect-twitch-extension">Preselect</Link><Link href={links[4][1]+"#rankings"}>Leaderboard</Link></div>}
  </nav>;
}
