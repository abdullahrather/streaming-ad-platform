# <img src="docs/images/logo.svg" width="40" alt=""> Streaming Ad Platform

[![CI](https://github.com/abdullahrather/streaming-ad-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/abdullahrather/streaming-ad-platform/actions/workflows/ci.yml)
[![CodeQL](https://github.com/abdullahrather/streaming-ad-platform/actions/workflows/codeql.yml/badge.svg)](https://github.com/abdullahrather/streaming-ad-platform/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/abdullahrather/streaming-ad-platform)](https://github.com/abdullahrather/streaming-ad-platform/releases)
[![Documentation](https://img.shields.io/badge/docs-guides%20and%20results-6366F1)](https://adplatform.abdullahrather.com)
[![License: MIT](https://img.shields.io/github/license/abdullahrather/streaming-ad-platform)](./LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/abdullahrather/streaming-ad-platform)](https://github.com/abdullahrather/streaming-ad-platform/commits/main)

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

An ad platform for a streaming service. Companies upload video ads and plan campaigns as a team, the platform decides which ad plays in each ad break, a real player shows it, every view and click is measured, and a live dashboard shows how each campaign is performing.

Built with Node.js, TypeScript, Express, Prisma, PostgreSQL, Redis and FFmpeg, with a React dashboard. It has been load-tested at 10,000 events per second for five minutes with none lost or double-counted, including through a worker crash. See the [load test results](./docs/load-test.md). All brands, shows and traffic in the demo are fictional.

**[Documentation](https://adplatform.abdullahrather.com)** · [What it does](docs/features.md) · [How an ad gets to a viewer](docs/how-it-works.md) · [Load test](docs/load-test.md) · [Run it](#run-it)

[![A walkthrough of the dashboard](docs/images/demo.gif)](https://adplatform.abdullahrather.com/#video)

**[Watch the video](https://adplatform.abdullahrather.com/#video)** (a minute and a half): an ad reaching a viewer, and what the advertiser sees of it.

| | |
|---|---|
| ![One campaign with delivery, trends and breakdowns](docs/images/campaign-dark.png) | ![An ad playing in the demo player, with its live event log](docs/images/player.png) |
| ![Why a campaign is behind, worked out with no AI, and a suggested change waiting for approval](docs/images/delivery-check.png) | ![A saved weekly report with its preview and email schedule](docs/images/reports.png) |

The companies, shows and viewers are made up.

## What it does

- **Chooses the ad:** for each ad break, from the campaigns that match the viewer and still have budget, with frequency caps, schedules, pacing and second-price auctions.
- **Plays it:** uploads are converted, reviewed by a person and served as standard VAST, with a demo streaming site to watch them on.
- **Counts it once:** events go through a queue, so a retry or a crash can't lose an event or count it twice.
- **Shows what happened:** live charts, reach and frequency, A/B tests, comparisons, scheduled reports as CSV and PDF, and alerts.
- **Explains it:** each campaign says why it's behind, worked out without AI. An optional assistant answers questions and suggests changes that a person approves.
- **Bills it:** a prepaid balance, invoices, EU VAT, currencies and publisher revenue.
- **Looks after itself:** metrics, logs, traces, alerts, and daily backups that are restored to prove they work.

[All of it in detail](docs/features.md). This is a working demonstration, not a system that has run under real load: see the [known limits](docs/limits.md).

## Run it

You need Node.js 22 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs Redis. PostgreSQL and FFmpeg install with the project. No paid service is needed.

```bash
npm install
npm run dev
```

Open **http://localhost:5173** and choose a demo account. The demo streaming site is at **http://localhost:5173/watch**.

- [More about running it](docs/run-locally.md): the demo accounts, things to try, Docker, monitoring and all scripts
- [Operations](docs/operations.md), [security](docs/security.md) and [privacy](docs/privacy.md)
- [The API](docs/api.md) and [the AI assistant](docs/ai.md)

## Project layout

```
prisma/          Database schema, migrations and demo data
scripts/         Local database and dev startup
src/lib/         Storage, video conversion, email, security
src/modules/     account, admin, ai, alerts, audit, auth, billing, campaigns, creatives, delivery, demo, dev,
                 docs, playback, reports, segments, shows, team
src/middleware/  Sign-in and permission guards, API key guard, error handling
tests/           Integration tests against a real PostgreSQL
site/            The documentation site, made from docs/
web/             The React dashboard, the demo streaming site and the player SDK
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Released under the [MIT License](./LICENSE).
