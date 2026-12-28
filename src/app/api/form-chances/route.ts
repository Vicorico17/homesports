import { getMatches } from "@/lib/matches";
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
  return Response.json(Object.fromEntries(fixtures.map(f=>{
    return [f.match,{a:f.a,b:f.b,values:feed.matches.find(m=>m.id===f.match)?.formEstimate??null}];
  })),{headers:{"Cache-Control":"public, max-age=120, s-maxage=300"}});
}
