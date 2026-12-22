import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getMatches } from "@/lib/matches";
import { eligible, type Fixture } from "@/lib/predictions";

type Namespace = { getByName(name:string): {fetch(url:string,init:RequestInit):Promise<Response>} };
const cookie = "__Host-hs-player";
const headers = {"Cache-Control":"private, no-store"};
const fail = (error:string,status:number)=>NextResponse.json({error},{status,headers});

async function handle(request: NextRequest) {
  const game = request.nextUrl.searchParams.get("game");
  if (game !== "lol" && game !== "valorant") return fail("Unknown game.",400);
  const action = request.method === "POST" ? "pick" : request.method === "DELETE" ? "delete" : "read";
  if(action !== "read" && (request.headers.get("x-hs-same-origin") !== "verified" ||
    request.headers.get("content-type") !== "application/json")) return fail("Invalid request.",403);
  const session = request.cookies.get(cookie)?.value;
  const existing = session && /^[a-f0-9]{64}$/.test(session) ? session : null;
  const token = existing ?? (action==="pick" ? crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-","") : null);
  const player = token ? Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))).toString("hex") : null;
  try {
    let team: number | undefined, fixture: Fixture | null | undefined;
    if(action === "pick"){
      if(Number(request.headers.get("content-length"))>256) return fail("Invalid pick.",400);
      const data = await request.json().catch(()=>null);
      if(!Number.isSafeInteger(data?.match) || !Number.isSafeInteger(data?.team)) return fail("Invalid pick.",400);
      const feed = await getMatches(game);
      if(feed.demo || feed.sourceStatus!=="healthy") return fail("Schedule delayed. Please try again later.",503);
      const match = feed.matches.find(m=>m.id===data.match);
      fixture = match && eligible(match,Date.now());
      team=data.team;
      if(!fixture || !team || ![fixture.a,fixture.b].includes(team)) return fail("This match has changed or closed.",409);
    }
    const {env} = getCloudflareContext();
    const ns = (env as unknown as {PREDICTIONS:Namespace}).PREDICTIONS;
    const matches = (request.nextUrl.searchParams.get("matches") ?? "").split(",",200)
      .map(Number).filter(n=>Number.isSafeInteger(n) && n>0);
    const call = (name:string)=>ns.getByName(name).fetch("https://board.internal/",{
      method:"POST",body:JSON.stringify({player,action,team,fixture,matches})
    });
    if(action==="delete" && player){
      const other = await call(game==="lol"?"valorant":"lol");
      if(!other.ok) return fail("Please retry deletion.",503);
    }
    const result = await call(game);
    const response = NextResponse.json(await result.json(),{status:result.status,headers});
    if(result.ok && action!=="read") response.cookies.set(cookie,action==="delete"?"":token!,{
      maxAge:action==="delete"?0:180*86400,secure:true,httpOnly:true,sameSite:"lax",path:"/"
    });
    return response;
  } catch { return fail("The prediction board is temporarily unavailable.",503); }
}
export {handle as GET,handle as POST,handle as DELETE};

