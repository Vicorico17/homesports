import { getMatches } from "@/lib/matches";
import { panda } from "@/lib/pandascore";
import { recentForm, formWinChances, type FormMatch } from "@/lib/match-preview";
import { eligible } from "@/lib/predictions";

export async function GET(request:Request) {
  const params=new URL(request.url).searchParams;
  const game=params.get("game");
  if(game!=="lol" && game!=="valorant") return new Response(null,{status:400});
  const ids=new Set(params.get("ids")?.split(",",6).map(Number));
  const feed=await getMatches(game);
  if(feed.demo || feed.sourceStatus!=="healthy") return new Response(null,{status:503});
  const now=Date.now();
  const fixtures=feed.matches.flatMap(m=>{
    const f=ids.has(m.id) && eligible(m,now);
    return f?[f]:[];
  });
  const teams=new Set(fixtures.flatMap(f=>[f.a,f.b]));
  const histories=new Map<number,FormMatch[]>();
  await Promise.all([...teams].map(async id=>{
    const rows=await panda<FormMatch[]>("teams/"+id+"/matches?filter[status]=finished&sort=-end_at&per_page=100",300);
    if(Array.isArray(rows)) histories.set(id,rows);
  }));
  return Response.json(Object.fromEntries(fixtures.map(f=>{
    const form=(id:number)=>recentForm(histories.get(id)??[],id,game,now,f.match);
    return [f.match,{a:f.a,b:f.b,values:formWinChances(form(f.a),form(f.b))}];
  })),{headers:{"Cache-Control":"public, max-age=120, s-maxage=300"}});
}
