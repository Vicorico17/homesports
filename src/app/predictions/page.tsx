import { pageMetadata } from "@/lib/site-discovery";
import { getMatches } from "@/lib/matches";
import { eligible } from "@/lib/predictions";
import { Predictions } from "./predictions";
import "./predictions.css";

export const metadata = pageMetadata("/predictions");

export default async function Page({searchParams}:{searchParams:Promise<{game?:string}>}) {
  const game = (await searchParams).game === "valorant" ? "valorant" : "lol";
  const feed = await getMatches(game);
  const now = Date.parse(feed.updatedAt);
  const fixtures = feed.matches.flatMap(m=>{
    const f = eligible(m,now);
    return f ? [f] : [];
  }).sort((a,b)=>a.kickoff-b.kickoff);
  return <Predictions key={game} game={game} fixtures={fixtures} healthy={!feed.demo && feed.sourceStatus==="healthy"}/>;
}
