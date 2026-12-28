"use client";
import {useState} from "react";
import type {Fixture} from "@/lib/predictions";
import type {Game} from "@/lib/game";

export function SharePick({f,team,game}:{f:Fixture;team:number;game:Game}){
  const [error,setError]=useState(false);
  async function share(){
    setError(false);
    try {
      const canvas=document.createElement("canvas");
      canvas.width=1080;canvas.height=1080;
      const ctx=canvas.getContext("2d")!;
      const gradient=ctx.createLinearGradient(0,0,1080,1080);
      gradient.addColorStop(0,"#293e25");gradient.addColorStop(1,"#0b0c0c");
      ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1080);
      const line=(s:string,y:number,size:number,color="#faf9ef")=>{
        ctx.fillStyle=color;ctx.font="bold "+size+"px Arial";ctx.fillText(s,75,y,930);
      };
      const lime="#b8f36a";
      line("HOMESPORTS    /    "+game.toUpperCase(),110,40,lime);
      line(f.league+"   /   "+new Date(f.kickoff).toLocaleDateString("en-GB",{dateStyle:"medium"}),215,36);
      line(f.home,370,78);line("VS",450,38,lime);line(f.away,555,78);
      ctx.fillStyle=lime;ctx.fillRect(75,650,930,4);
      line("MY WINNER",745,36,lime);line(team===f.a?f.home:f.away,860,90,lime);
      line(location.host+"   /   Make your pick",1000,35);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve));
      if(!blob) throw Error();
      const file=new File([blob],"homesports-"+f.match+".png",{type:"image/png"});
      if(navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],text:"My pick: "+(team===f.a?f.home:f.away)+" "+location.origin+"/predictions?game="+game});
      }else{
        const link=document.createElement("a");
        link.href=URL.createObjectURL(file);link.download=file.name;link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }
    } catch(e){if(!(e instanceof DOMException && e.name==="AbortError")) setError(true)}
  }
  return <button type="button" onClick={share}>{error?"Retry sharing":"Share pick / PNG"}</button>;
}
