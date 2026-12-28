"use client";
import {usePathname,useSearchParams} from "next/navigation";
import {Suspense} from "react";
import Link from "next/link";

export function MobileNav(){return <Suspense fallback={null}><Dock/></Suspense>}
function Dock(){
  const path=usePathname();
  const search=useSearchParams();
  const val=path.startsWith("/valorant")||search.get("game")==="valorant";
  const prefix=val?"/valorant":"";
  const links=[
    ["Matches",prefix||"/","M3 5h18v14H3z M12 5v14 M3 9h4v6H3 M21 9h-4v6h4"],
    ["Results",prefix+"/results","M4 20v-7h4v7z M10 20V4h4v16z M16 20V9h4v11z"],
    ["Daily games","/play","M6 6h12l4 13h-4l-3-4H9l-3 4H2z M7 10h4 M9 8v4 M15 10h2"],
    ["Preselect","/preselect-twitch-extension","M3 4h18v14H9l-5 3V4 M10 8v6l5-3z"]
  ];
  return <nav className="mobile-dock" aria-label="Mobile navigation">
    {links.map(([label,href,d])=><Link key={label} prefetch={false} aria-current={(path===href || (label==="Matches" && [prefix+"/live",prefix+"/calendar"].includes(path)))?"page":undefined} href={href}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={d}/></svg>{label}</Link>)}
  </nav>;
}
