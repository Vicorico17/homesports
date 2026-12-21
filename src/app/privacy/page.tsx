import { pageMetadata } from "@/lib/site-discovery";
import Link from "next/link";


export const metadata = pageMetadata("/privacy");

export default function PrivacyPage() {
  return <main className="competition-page"><Link href="/">← Back to matches</Link><div className="competition-heading"><div><p className="eyebrow">HOMESPORTS</p><h1>Privacy</h1></div></div><section className="privacy-copy"><p>HomeSports uses Vercel Web Analytics to understand aggregate page views and product actions such as opening a stream, viewing a match or competition, or completing a daily game. We do not send email addresses, private messages, or payment details through analytics.</p><p>Daily game progress, saved teams and spoiler preferences are stored in this browser. Optional notifications work while the board stays open. Calendar subscriptions request public match data for the teams you choose.</p><p>When you make a prediction we set a secure browser cookie for 180 days. Cloudflare stores picks under a random identifier. Only aggregate counts, generated aliases and leaderboard records are public. Picks expire 90 days after the fixture. Use Delete my picks on the predictions page before clearing your cookie to remove both games’ picks immediately. Losing the cookie prevents access to your previous picks.</p><p>Match, team, roster, and competition information is supplied by third-party esports data providers. Opening a stream or another external link takes you to that provider&apos;s service and privacy policy.</p><p>Questions, privacy requests, and data-quality reports can be filed through the <a href="https://github.com/Vicorico17/homesports/issues">HomeSports support tracker</a>. No account is required to use the matchboard.</p></section></main>;
}
