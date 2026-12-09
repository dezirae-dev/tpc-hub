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

## Data notes
- Meta: ad-level insights, leads = `lead` actions. FUB: `/v1/people`. GA4: service account (viewer on the property).
- Flag rules live in `lib/flags.js`.
