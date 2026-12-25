# API

Interactive docs are at `/docs`, and the raw OpenAPI document is at `/openapi.json`. They are generated from the validation schemas, and a test fails if a route is undocumented.

Dashboard routes need `Authorization: Bearer <token>` from login. Ad server routes need an `x-ingest-key` header.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/live` | Service status, without using the database |
| `GET` | `/health` | Service and database status |
| `GET` | `/auth/options` | Which sign-in options apply here |
| `POST` | `/auth/register` | Create an account and organisation |
| `POST` | `/auth/login` | Sign in; limited to 20 attempts per 15 minutes |
| `POST` | `/auth/two-factor` | Finish signing in with a code |
| `POST` | `/auth/refresh` | Replace an expired access token |
| `POST` | `/auth/forgot-password` | Send a reset link |
| `GET` | `/auth/me` | Your profile and organisations |
| `GET` | `/creatives` | List a campaign's video ads |
| `POST` | `/creatives` | Upload a video ad |
| `PATCH` | `/creatives/:id` | Change an ad's share of delivery |
| `POST` | `/player-tokens` | Exchange the ad server key for a player token |
| `GET` | `/vast` | Get an ad as VAST XML, for video players |
| `GET` | `/track/{event}` | Report ad progress, with a signed link from the VAST |
| `GET` | `/click` | Record a click and redirect |
| `GET` | `/player/catalogue` | Shows the demo site can play |
| `DELETE` | `/player/profile` | Delete a viewer's viewing profile |
| | `/account/*` | Password, devices and two-factor settings |
| | `/team/*` | Members, invitations and activity |
| | `/admin/*` | The admin console |
| `GET` | `/campaigns` | List campaigns, with `status`, `page` and `limit` |
| `POST` | `/campaigns` | Create a campaign |
| `GET` | `/campaigns/:id` | Read a campaign |
| `PATCH` | `/campaigns/:id` | Change a campaign, including pausing and resuming |
| `DELETE` | `/campaigns/:id` | Delete a campaign and its metrics |
| `GET` | `/campaigns/analytics` | Totals, pacing and spend per campaign, with `from` and `to` |
| `GET` | `/campaigns/analytics/timeseries` | Performance over time across campaigns |
| `GET` | `/campaigns/analytics/summary` | Totals for a period and the period before it |
| `GET` | `/campaigns/compare` | Two to four campaigns side by side, with `ids` |
| `GET` | `/campaigns/:id/analytics` | One campaign with its trend, breakdowns, reach and frequency |
| `GET` | `/campaigns/:id/diagnosis` | Why a campaign is behind and whether it will reach its goal, with no AI |
| `POST` | `/campaigns/forecast` | Predict delivery and reach before launching |
| `GET` | `/segments` | List audience segments |
| `POST` | `/segments` | Create an audience segment |
| `POST` | `/reports/run` | Run a report without saving it |
| `POST` | `/reports/export` | Download a report as CSV or PDF, with `format` |
| | `/reports/*` | Save, schedule, download and send saved reports |
| `GET` | `/alerts` | Campaign alerts, with `status=open` or `all` |
| `GET` | `/ai/status` | Whether the AI assistant is on, and which model it uses |
| `POST` | `/ai/ask` | Ask a question about your campaigns |
| | `/ai/campaigns/:id/recommendations` | List or ask for suggested changes |
| `POST` | `/ai/recommendations/:id/approve` | Apply a suggested change; also `/reject` |
| `POST` | `/ai/draft-campaign` | Draft a campaign from a written brief |
| | `/ai/settings`, `/ai/local/*` | Admin settings: provider, key, connection test, Ollama models and downloads |
| `GET` | `/billing` | Your balance, what running campaigns hold, history and invoices |
| `GET` | `/billing/invoices/:id/pdf` | Download an invoice |
| `PUT` | `/billing/details` | Billing details: address, country, VAT ID and currency |
| | `/billing/checkout`, `/billing/stripe/webhook` | Card payments through Stripe |
| | `/billing/organisations`, `/billing/revenue` | Admin: every balance, adding credit, plans, and publisher revenue |
| `GET` | `/shows` | The show catalogue |
| `GET` | `/ad-decision` | Choose an ad: `showId`, `slot`, `country`, `device` |
| `POST` | `/events` | Queue a batch of ad events, each with an `eventId` and `occurredAt` |

![API docs](images/api-docs.png)
