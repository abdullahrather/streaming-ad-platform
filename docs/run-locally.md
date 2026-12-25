# Run it locally

You need Node.js 22 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs Redis. PostgreSQL and FFmpeg install with the project.

```bash
npm install
npm run dev
```

Open **http://localhost:5173** and choose a demo account. The demo streaming site is at **http://localhost:5173/watch**, and interactive API docs are at **http://localhost:3000/docs**. Press `Ctrl+C` to stop.

The first run creates a local PostgreSQL in `.data/`, sets up the tables, and adds 30 days of demo data, including short fictional videos made with FFmpeg. Your data stays between runs. To start fresh, stop the app, delete `.data/`, and run `docker compose down -v`.

Redis keeps running in Docker after you stop the app, so queued events are safe. To stop it, run `docker compose stop redis`.

| Account | Email | Password | Sees |
|---|---|---|---|
| Owner | `advertiser@example.com` | `advert1234` | Brightline Media: campaigns and team |
| Manager | `manager@example.com` | `manager1234` | Brightline Media: campaigns and activity |
| Analyst | `analyst@example.com` | `analyst1234` | Brightline Media: read-only |
| Other company | `rival@example.com` | `rival1234` | Casa Creative, kept apart from Brightline |
| Admin | `admin@example.com` | `admin1234` | Everything, plus the admin console |
| Guest | `guest@example.com` | `guest-demo` | Everything, read-only |

## Things to try

Create a campaign targeting one country and watch it start delivering within seconds. Pause it and see the numbers stop. Compare Connected TV with Mobile on a campaign's page. Then open **Reports**, press **Send now** on the weekly summary, and find it in the local mailbox with its CSV and PDF attached.

## Docker

With Docker installed, this runs the database and the app at **http://localhost:3000**:

```bash
docker compose up --build
```

To add monitoring and backups (Grafana at **http://localhost:3001**), run `npm run stack`. See [the operations guide](operations.md).

For a real deployment, build the `production` image target and set `DATABASE_URL`, `JWT_SECRET` and `INGEST_API_KEY`. The app refuses to start in production with the placeholder secrets.

## Running it in production

`npm run stack` starts the platform with its monitoring and backups in Docker: Grafana, Prometheus, Alertmanager, Loki for logs, Tempo for traces, and a backup service.

- **Logs** are structured JSON with a request ID on every line, linked to their traces.
- **Metrics** at `/metrics` cover request times by route, ad decisions, events and the queue, whether Postgres and Redis answer, and backups.
- **Traces** follow each request through Express and Redis.
- **Alerts** email the platform admins when something breaks, such as a database not answering, failing requests, ad breaks getting no ads, a stalled event worker, or a backup that's too old or won't restore. With Redis stopped, the alert email arrived in 97 seconds.
- **Backups** are taken daily and restored into a scratch database to prove they work, checking every table's row count. CI runs the same restore drill on every pull request.

See [the operations guide](operations.md).

![Grafana dashboard: services up, backups, request times, ad breaks and events, with a Redis outage and recovery](images/grafana.png)

## Public demo

`render.yaml` deploys a read-only demo: the app and Redis on Render's free plans, and its database on Neon's free plan. This setup hasn't been tested with Redis. Demo mode leaves only the guest account with a known password, runs traffic only while someone is viewing, and refreshes its data when it's more than a week old. The first visit after a quiet period takes about a minute while the app wakes up.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start everything |
| `npm test` | Run the integration tests |
| `npm run test:e2e` | Run the browser tests against the running app (see [CONTRIBUTING.md](../CONTRIBUTING.md)) |
| `npm run test:coverage` | Tests with a coverage report |
| `npm run lint` | Lint the API |
| `npm run format` | Format the code |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Compile the API |
| `npm run load:test` | Run the load test and check the totals |
| `npm run forecast:check` | Test forecast accuracy against held-out history |
| `npm run db:seed` | Replace all data with fresh demo data |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run db:backup` | Back up the database |
| `npm run db:restore-drill` | Back up, restore into a scratch database, and check every table |
| `npm run db:restore` | Restore a backup, into another database or over the live one |
| `npm run stack` | Run everything in Docker with monitoring and backups |
