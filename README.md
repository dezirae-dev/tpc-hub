# TPC Hub

Internal hub for The Premier Connection: ad approvals, leads, sources and costs, traffic, Home Base (projects, tasks and ideas inbox, moved in from Jordana's artifact), AI brainstorm, personal performance. Home page flags what needs attention.

## Deploy
1. Vercel > Add New Project > import this repo.
2. Storage tab > Create > Upstash Redis (adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`).
3. Settings > Environment Variables: copy from `.env.example`. Only `DASH_PASSWORD` and `HUB_API_TOKEN` are required; every integration shows sample data until its key is added.
4. Redeploy.

## Claude / scheduled tasks
Bearer token `HUB_API_TOKEN`:
- `GET /api/claude/packages`, `POST /api/claude/packages[?notify=1]` upsert approval packages (notify pings Jordana in #marketing-updates)
- `GET /api/claude/decisions`
- `GET /api/claude/homebase` Home Base projects, tasks, ideas (shared items only)

## Home Base
The Home Base tab (`/tasks`) runs `public/homebase.html` with storage in KV (`homebase:store`, seeded once from `data/homebase-seed.json`). Jordana is the owner: she can add or remove areas and keep private items. Optional `ANTHROPIC_API_KEY` turns on "Pull out ideas" from meeting notes.

## Freshness and connections
- `/connections` shows each source (Meta, Follow Up Boss, GA4, storage, nightly sync, Slack): working or not, when it last worked, and how to fix it. The sidebar shows a red pill when a source is down.
- Caches: FUB 5 min, Meta 10 min, GA4 15 min. Open pages re-render every 5 minutes and when you return to the tab; the Refresh button skips the caches (`POST /api/refresh`).
- If a source fails, the last good numbers stay on screen with their age, and the failure is the first item in Fix now. Errors are never shown as $0 or empty.
- Ad cards re-sync with Meta every 10 minutes while the hub is open; cards linked to ads no longer in the ad account move to Past.
- Vercel Cron hits `/api/cron/meta-sync` daily (needs `CRON_SECRET`) and refreshes every source.

## Data notes
- Meta: ad-level insights for Meta's Last 7 / Last 30 days (full days, like Ads Manager), leads = `lead` actions. Only Jordana The Florida Broker (3084700401866377); the old TPC ad account is retired.
- GA4: full days through yesterday vs the 7 days before; days with no sessions count as 0.
- FUB: "not contacted" uses FUB's `contacted` flag (falls back to no logged activity). FUB: `/v1/people`. GA4: service account (viewer on the property).
- Flag rules live in `lib/flags.js`.
