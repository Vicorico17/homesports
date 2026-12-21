# HomeSports on Cloudflare Workers

Production runs at https://homesports.vic-cazacu.workers.dev. The notes below this section predate the Cloudflare migration. Use Node 24, npm ci, npm test, npm run lint and npm run cf:deploy. Keep PANDASCORE_API_KEY and GRID_API_KEY in Wrangler secrets. The worker.js entry point and PredictionBoard SQLite binding in wrangler.jsonc are required for voting.

Favorites stay in the current browser. Ten-minute reminders require notification permission and an open board. Predictions use a secure browser cookie, separate per-game leaderboards and provider-verified outcomes. Picks expire 90 days after kickoff. Users can delete both games’ picks from Scoring & privacy. Historical player stats depend on verified GRID coverage.

# HomeSports

An importance-ranked League of Legends and Valorant esports matchboard. Visitors can switch between the two games; Valorant lives under `/valorant` with its own matches, results, calendar, teams, competitions, and brackets.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `PANDASCORE_API_KEY` in `.env.local` to use the live PandaScore feed. Without it, the UI uses three clearly labelled demo matches.

Match-winner odds from Odds-API.io are supported on both game boards but disabled by default pending product-policy review. In an approved environment set `ENABLE_ODDS=true` and `ODDS_API_KEY`. Unmatched games show no odds. `ODDS_BOOKMAKERS` and `ODDS_MAX_EVENTS` are optional. Prices are decimal market averages, refreshed through a 60-second cache, not a betting offer or guaranteed live price. There are no wager or affiliate links. Riot's developer policy prohibits betting or gambling functionality and requires review of product changes, so confirm whether displaying odds is permitted before enabling this feature publicly.

Visible, online matchboards refresh about once a minute. Background/offline tabs pause, requests do not overlap, and failures back off up to 15 minutes. The initial server feed is reused instead of immediately fetched again; failed refreshes retain the displayed schedule. A shared 60-second Next.js Data Cache stores the normalized match feed separately for LoL and Valorant, so pages, API polling, calendars, and Worlds reuse processing as well as upstream data. A feed regeneration requests three to five match pages, fetching second pages only when the first is full; monitor combined provider usage and rate limits in production. Valorant's running match endpoint does not provide live round-by-round telemetry, so the site only displays the match status and series scores published by the provider.

The Worlds 2026 promotional hub was retired after the final; `/worlds` returns 404. Historical matches remain available through Results, tournament and season pages, match previews, and the preserved `/api/worlds` feed. The public schedule is available without an account and becomes an agenda on small screens. Follow buttons, the Following tab, personal calendar controls, and login forms are no longer exposed. Previous local follow data and public `/api/calendar/team/<id>` feeds are preserved for existing users; the spoiler preference remains in the current browser.

The Supabase authentication module is retained as unused scaffolding; `/login` now explains that no account is needed.

Accounts are intentionally disabled in the public beta. Do not set `NEXT_PUBLIC_ENABLE_ACCOUNTS=true` until cookie-based SSR sessions, Row Level Security, account deletion, and data export are implemented. Previously saved follows stay in the browser and existing team calendar feeds contain public schedule data. No stored records or feeds are deleted by the match-focused UI change.

Every pull request and push to `main` runs lint, unit tests, a production build, and the isolated production cache smoke test in GitHub Actions. The live-data badge shows the latest successful feed refresh; if PandaScore is unavailable, the site labels the fallback as degraded demo data.

See [TODO.md](./TODO.md) for the prioritized product, reliability, account, alert, and revenue work.

## Read-only agent access

`/agents` links to a Markdown guide, `/llms.txt` discovery, and `/api/agent/openapi` (OpenAPI 3.1). `/api/agent/matches` reuses the shared feed and supports `game`, `status`, `q`, `min_importance`, `limit` (up to 50), `offset`, and `include_results`. Scores are omitted unless explicitly requested. Responses preserve provider quality, demo labels, source timestamps, coverage limits, and canonical match citations. No credentials, accounts, follows, odds, or write actions are exposed. Clients should fetch no faster than once per minute per game.

Site-wide discovery uses a shared public-route inventory: `/api/agent/site` provides a static JSON catalog, `/llms.txt` links to every main section, and `/llms-full.txt` provides the same complete navigation/usage guide as `/agents/index.md`. The catalog describes all public content page families, including team, competition, season, bracket, match, puzzle, privacy, and prototype pages. It is not a dump of every dynamic page. Detail pages remain server-rendered HTML; no new roster, standings, puzzle-progress, or Twitch-action API is exposed.

The sitemap uses cached feeds and a five-minute route revalidation target (the shared one-minute feed can trigger earlier revalidation) and includes valid match, team, tournament, season, and provider-indicated bracket URLs from the existing non-demo feeds. It makes no extra history requests and is not an exhaustive archive. Canonical metadata distinguishes League live/results/calendar/privacy/bracket pages and game-specific match previews. Unavailable matches remain noindex. Every page advertises discovery/guide/OpenAPI links and safe WebSite JSON-LD. Structured metadata contains site descriptions, not hidden scores, fabricated event details, or private browser state. Indexability does not guarantee indexing or reduce crawler traffic; monitor provider usage when these URLs are discovered.

Match schema 1.1 adds canonical team/tournament/season/bracket links and `source.freshUntil` (nullable), preserves `source.updatedAt`, and returns streams only for running matches. `updatedAt` is the oldest available populated source-page timestamp, with a load-time fallback, not each record's change time. The earliest per-page freshness deadline can reveal stale cached responses. Results still require opt-in; unknown identifiers never become invented links. Descriptions distinguish current rosters from tournament squads and uncalibrated form estimates from odds.

Tests compare the route inventory with actual Next.js content routes, exercise canonical links and spoiler-safe projections, and check rendered HTML/discovery resources in the synthetic-provider smoke test. No credentials or new provider integrations are needed.

This is HTTP access, not a deployed MCP connector. The shared ChatGPT/Claude connector proposal, release gates, and existing Twitch prototype assessment are in [docs/agent-access-review.md](./docs/agent-access-review.md). Confirm data-provider redistribution rights and add traffic controls before broadly advertising the machine interface.

## Preselect Twitch Extension

HomeSports includes the complete Preselect Twitch Extension source in [`projects/preselect-twitch-extension`](./projects/preselect-twitch-extension) and a product page at `/preselect-twitch-extension`. Preselect lets viewers predict professional League of Legends champion lock-ins during live co-streams and compete on game and series leaderboards. Its production-readiness work is tracked in the nested [`TODO.md`](./projects/preselect-twitch-extension/TODO.md).

## Importance rating

The rules live in `src/lib/matches.ts` and are intentionally transparent:

- 5 stars: international finals and knockout matches, top-league finals
- 4 stars: international event matches and top-league playoff series
- 3 stars: LCK, LPL, LEC, LTA and LCP regular season; other playoffs
- 2 stars: other regional competition
- 1 star: development and academy leagues

Next iteration: add a small editable team/rivalry boost table after observing the real schedule.

## Daily League games

`/play` includes champion clues, name scrambles, portrait pairs, ultimate identification, and champion-title quizzes. The puzzle pool contains 46 champions; the autocomplete roster contains 173 names from Riot Data Dragon 16.20.1. Artwork is checked into `public/league`, so playing does not require a Riot CDN request. Names, classes, titles, passives, and ultimates come from Data Dragon; region associations are editorial hints. Classes are not claimed to be current lane assignments.

Refresh the data and artwork with `node scripts/update-challenge-data.mjs <version>`. Review generated changes and bump the saved-progress version when the puzzle pool changes. The expanded pool uses `homesports:daily:v3` so older answers are not applied to different puzzles. Data source: https://developer.riotgames.com/docs/lol#data-dragon.

All five puzzles rotate automatically at 00:00 UTC without a scheduled server job. Each guessing mode cycles through all 46 champions before repeating, with distinct answers across modes on a given day. Memory uses six new champions each day and a date-seeded layout. The reset countdown updates every second; returning to a background tab refreshes the day immediately. Saved progress is scoped to the UTC date and game, so yesterday’s completion never locks today’s game.

## Worlds promotion retired

After the completed final (Gen.G 1–3 Bilibili Gaming), the homepage tournament/final spotlight, Worlds navigation, public `/worlds` page, and its discovery entries were removed. The homepage no longer fetches Worlds or GRID data. Generic match views, Results, Daily Games, historical feeds, tournament records, and marketing archives remain intact. Event artwork and historical data adapters are retained. Completion was confirmed by the [Post-Match Team final report](https://www.reddit.com/r/leagueoflegends/comments/1xwh6et/geng_vs_bilibili_gaming_world_championship_2026/).

The retained banner at `public/worlds/worlds-2026.jpg` is Riot’s official Worlds 2026 artwork from the [Worlds 2026 primer](https://lolesports.com/en-GB/news/worlds-2026-primer).

## Match previews

Match cards on the boards and Worlds views open `/match/<id>?game=lol` (or `game=valorant`). Team links and stream buttons keep their separate actions. Published Worlds bracket matches also open previews; synthetic fallback brackets do not receive match links.

Previews include team logos, optional series scores, and transparent recent-form win estimates. The estimate uses up to 10 completed series per team in the preceding 180 days, with at least five valid results required for each team. Scores are matched by team ID; other games, duplicate records, tied/incomplete results, and results after the cutoff are excluded. Smoothed win rates `(wins + 2) / (series + 4)` are compared using relative win/loss odds and normalized to 100%. This is an uncalibrated heuristic, not bookmaker or live odds, and does not model strength of opposition, drafts, or roster changes. In-progress matches retain a pre-series cutoff. Finished/cancelled matches and insufficient-data cases show no forecast. No odds integration is enabled by this feature.

## CPU and cache regression checks

Run `npm run lint`, `npm test`, `npm run build`, and `npm run test:cache`. The cache smoke test builds a temporary copy with a synthetic provider, makes local requests, and removes that copy afterward. It never uses production credentials or calls external providers and does not replace the normal `.next` build.

Team, tournament, season, and bracket routes for both games use on-demand ISR (`generateStaticParams` returns an empty array). The first visit generates the page; subsequent visits share the complete rendered response. Match previews remain dynamic because their game comes from the query string. Calendar responses are CDN-cacheable for five minutes, with a one-minute stale-while-revalidate window. Live boards and shared feeds retain their one-minute refresh target; ISR/CDN responses may briefly be stale during background regeneration.

After deploying, compare the same traffic window's Active CPU, invocation counts, route cache hits, and PandaScore 429s in Vercel. Check live-score freshness and both games. This reduces avoidable processing; it is not a traffic cap and does not restore an already-exhausted team quota. Do not deploy or change the Vercel plan as part of running these local checks.

## Provider resilience and hydration

All PandaScore reads share a warm-process request guard: identical in-flight reads/JSON parsing are coalesced, at most three requests run concurrently, and a 429 pauses queued/new requests for `Retry-After` (60 seconds if absent/invalid). Requests time out after ten seconds with no immediate retries. This is per-process coordination, not an account-wide distributed rate limiter; the provider can still rate-limit the account. Failure logs identify the endpoint, numeric page and HTTP status, without credentials.

Only complete successful match feeds replace the shared Data Cache. Failed refreshes retain its last successful snapshot; on a first-ever cold miss, any successful pages remain available with a degraded label. Snapshots over three minutes old are also labelled degraded. Calendar outages return 503 rather than an empty subscription that could remove events.

Matchboard time labels use a fixed locale and UTC for server rendering and the first client render, then switch to device-local formatting after hydration. Countdowns start after hydration from one client clock and update each minute, avoiding timezone and clock-drift hydration mismatches. Tests cover these boundaries; the isolated cache test also simulates an expired snapshot, a provider 429 outage and successful recovery.

## Match-specific stream links

League and Valorant use PandaScore's stream list first. We keep every supported language, prefer official/main broadcasts, deduplicate equivalent URLs, recover supported embedded-player links and older match-specific stream fields, and reject unsafe or indirect URLs. Stream controls appear only while the match status is running (LIVE), never for upcoming or completed matches. Primary and alternate stream data remain available in the feed. The homepages list only live and upcoming matches; completed matches remain on each game’s Results page and in historical feeds. Duplicate Schedule navigation and stage-name labels on match cards are omitted, while calendar endpoints and competition data are preserved. Board, preview, Worlds, calendar and team/Valorant competition views share the same stream control and alternate-stream menu. Finished matches do not advertise a channel as a replay.

When the primary list is empty or invalid, the secondary source is **VLR.gg** for Valorant and Riot's official **LoL Esports** schedule for League. Only links attached to a uniquely identified match can be used. Valorant requires both full opponent names, competition/season evidence, schedule agreement within one minute, and a live source status for running matches. League requires the exact two full names and scheduled instant, plus an in-progress official event for a running match. Ambiguous, unread, missing, completed or incompatible records produce no fallback. Event-wide channel guesses, search links, and links copied from another match are never used.

Coverage is not guaranteed: lower-tier fixtures may have no broadcast, VLR may not list a stream, and the official League homepage exposes only its current schedule window. Changed team names, changed schedules or source markup can prevent a strict match. Live cards without a reliable link explicitly say “No verified stream available”; non-live cards show no stream controls or placeholder. A provider-listed broadcast is not independent proof that the channel is currently online.

Secondary work is bounded to 12 missing-link targets per batch, prioritizing live games, with at most two index pages, three event pages and eight detail pages for Valorant, or one official schedule page for League. Normalized fallback results use a five-minute shared Data Cache. A bounded warm-process page cache also reuses source pages across board, preview and Worlds requests (five minutes, at most 40 entries/20 MB), coalesces pending URLs, and globally allows at most two source requests at once. League's parsed schedule is reused too. Each lookup has an eight-second deadline, no credentials or redirects, no immediate retries, and response size limits. Failures never replace usable PandaScore links or fail the match feed. These warm-process limits are not a global distributed rate limiter.

Validation: `npm test` covers URL safety, official/main priority, alternate languages, exact-match source parsing, missing/ambiguous fixtures, live-only display rules, source failures, deadline/concurrency limits and cross-request cache reuse. The normal build and `npm run test:cache` remain required. In a worktree with an external `node_modules` symlink, use `npm run build -- --webpack` because Turbopack rejects that filesystem layout.

## Match-focused UI

Tournament and season pages for both games separate live matches, upcoming fixtures, and final results. The same text-and-dot LIVE badge appears on matchboards, Worlds, brackets, previews, and the public schedule. A live score lead is not styled as a completed-series win. Schedule rows include team links and match previews.

Browser zoom stays enabled. Narrow layouts and enlarged views reflow instead: headers and match details wrap, long names break safely, and the month calendar becomes a single-column public agenda below 700px. Mobile search controls use 16px text to avoid unwanted input-focus zoom. Brackets keep their own keyboard-focusable horizontal scroll area because rounds need a spatial layout.

For deterministic UI checks, run the app locally with `NODE_OPTIONS="--import $PWD/scripts/fixtures/ui-provider.mjs" PANDASCORE_API_KEY=local-ui-fixture ENABLE_ODDS=false npm run dev -- --webpack --port 3107`. The fixture blocks external server requests and supplies live, upcoming, and completed series in both games. `node scripts/test-match-ui.mjs` builds an isolated production copy and checks the rendered routes against that fixture, including badges, score handling, removed controls, and preserved calendar feeds. These rendered-HTML checks do not replace browser layout and interaction QA. Never use the fixture in a deployment.
## Roster provenance

Match previews read PandaScore tournament squads via `/tournaments/{id}/rosters`, not the team's current contracted players. They match the exact team ID and `current_videogame`; missing or ambiguous membership is shown as unavailable. Tournament squads are not confirmed match/map starters. A player's present-day activity or transfer does not remove them from a historical tournament roster.

Team pages separately show provider-listed current members, with identity/game validation and explicit inactive/non-player records omitted. They do not infer a starting five or mix a partial Leaguepedia parse with provider names/photos. G2 Valorant's current provider list is quarantined after a documented staff/creator mismatch; resolve it only through a fresh source-backed review. See [the scoped audit and remaining release gate](docs/audits/roster-integrity-2026-11-10.md). These safeguards do not independently certify every upstream roster or portrait.

### Provider refresh budget

Live matches and the newest results page retain a 60-second upstream cache. Upcoming pages use 300 seconds and the older results page uses 600 seconds, reducing a fully populated two-game feed from about 600 to 300 upstream requests per hour before other detail calls. Each page, including an empty live page, contributes its own freshness deadline. Old schedules are deduplicated against newer live/results records; a real provider outage still shows degraded data. Production functions are pinned to iad1 while the CDN continues to serve cached pages globally. This is not an account-wide quota guarantee, and it cannot reset a quota already exhausted at PandaScore.

## Historical Worlds final integration

The following records the retired integration. Its data adapters and tests remain in the repository, but the public final component and its refresh behavior were removed with the promotion.

The retired homepage included a Worlds 2026 final section with scores and compact game summaries visible immediately; each game, analysis section, player and statistic category expands on demand. Available schedule/results are labelled PandaScore; official GRID statistics are shown only after a successful Series State response. Missing values remain dashes. The section refreshes every minute and retains its last snapshot with a warning if refresh fails.

Set server-only `GRID_API_KEY` in `.env.local` to enable GRID Open Access. The adapter looks for one unambiguous Worlds series on November 14, 2026; set `GRID_WORLDS_FINAL_SERIES_ID` to the verified GRID series ID if discovery is ambiguous or paginated. Never use a PandaScore match ID here. The full snapshot query includes series and game totals, player combat/economy/vision metrics, inventories, abilities, effects, objectives, minion/monster/ward counts, multikills, Baron power plays, draft actions, structure health and map positions. All returned supported statistics are rendered in labelled groups with icons; internal identifiers and external-link metadata are omitted. Percentage fields retain GRID’s percentage units, gold differences retain their sign, and damage is explicitly labelled as all-target damage. Team logos come from the matching PandaScore opponents. Deprecated headshot fields are excluded because GRID rejects them for current LoL snapshots. A basic query is retried if the extended query is unavailable.

GRID authentication and the Series State schema were verified on November 14. Central Data identifies the final as series `3012986`; at verification time Series State returned an empty data object, which the UI treats as pending publication. Register at https://riot.grid.gg/register and log in at https://portal.grid.gg/login. The section refreshes through Next.js without exposing a standalone JSON export endpoint. Attribution uses GRID’s logo and required wording. Public endpoint references: [Central Data quick start](https://grid.helpjuice.com/3673199), [Series State](https://grid.helpjuice.com/3619413), and [Riot Open Access](https://grid.gg/riot-open-access/). The older quick start predates Riot access; the Riot announcement specifies a five-minute live delay. Open Access is for non-commercial experimentation; commercial deployment requires the appropriate GRID licence.

