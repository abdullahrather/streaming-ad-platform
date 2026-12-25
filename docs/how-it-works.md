# How an ad gets to a viewer

Streaming services with an ad tier show short ads before, during and after episodes. Three parties meet here:

- **The advertiser** wants their ad seen by the right people for a set budget.
- **The platform** has to choose an ad for every ad break and keep each campaign on schedule.
- **The viewer** watches, and the player reports what happened.

This app is the part in the middle:

```
 Advertiser ──── dashboard ───▶ Campaigns: budget, dates, targeting
                                    │
 Player: "ad break in this show" ──▶ GET /ad-decision ── picks the best campaign
                                    │
 Player: "it played, was clicked" ─▶ POST /events ────── adds up hourly totals
                                    │
 Advertiser ◀─── live charts ────── Analytics
```

The app includes demo traffic that plays the part of the viewers, so the numbers move while you watch. Run with `SIMULATE=0` to turn it off.

## From upload to playback

1. **Upload.** A manager uploads a video to a campaign. Files that aren't real videos, last under 5 or over 120 seconds, or are too small are refused straight away.
2. **Convert.** FFmpeg turns the upload into web-friendly H.264 in the background, with a preview image.
3. **Review.** A platform admin watches it on the **Ad review** page and approves or rejects it. The uploader is told by email. Until then the video stays private.
4. **Play.** Open the demo site and press play. Ads run before, during and after the episode, and a side panel shows each event the player reports.
5. **Measure.** Impressions, the 25%, 50% and 75% marks, completions and clicks reach the campaign's page, including a chart of how far viewers watch.

Run with `SIMULATE=0` to turn off demo traffic, and the dashboard shows only what you played yourself.

![An ad playing in the demo player, with its live event log](images/player.png)

![Admins approve ads before they can run](images/ad-review.png)

## How an ad gets chosen

For each ad break, the platform keeps campaigns that are active, inside their dates and schedule, under their limits, and matching the country, device, slot, show genre and audience.

Guaranteed campaigns behind schedule go first, furthest behind first. Auction campaigns then compete for the rest. Guaranteed campaigns ahead of schedule come last, and even-paced ones wait. A campaign is marked completed when it reaches its goal or budget, or passes its end date.

Real players use `/vast`, which only considers campaigns with an approved ad. `/ad-decision` also includes campaigns without one, which lets ad servers and demo traffic run on numbers alone.

## How events are counted

Events go through a queue, so the API stays fast and a failure can't lose or repeat them:

```
 Player or ad server
       │  each event has a unique ID
       ▼
 API ──▶ Redis script: drop IDs already seen, queue the rest (one atomic step)
                                │
                                ▼
 Worker ──▶ PostgreSQL transaction: save the totals and the queue entry's ID together
                                │
                                ▼
                     Remove the entry from the queue
```

- **A retry can't count twice.** Repeated event IDs are dropped, so sending a batch again is always safe. Events older than the one-hour duplicate window are refused.
- **A crash can't lose events.** An entry stays on the queue until its totals are saved. If a worker dies, another picks up its work.
- **A crash can't count twice.** The queue entry's ID is saved in the same transaction as the totals, so an entry redelivered after a crash changes nothing.

## How it stays fast

- **Decisions use no database.** Running campaigns are kept in memory and live delivery counts in Redis.
- **Limits are reserved, not checked afterwards.** Each ad is claimed in one atomic step, so a campaign can't pass its goal or budget, however many requests race.
- **Hourly rollups.** Events are added into one row per campaign, hour, show, slot, country and device, not stored one by one. The table grows with variety, not with traffic.
- **Batched writes.** The worker turns thousands of events into a few upserts.
- **One query per view.** Analytics run as a single SQL statement, so more campaigns never means more database round trips.
- **Reach in 12 KB.** Unique viewers are counted in HyperLogLog sketches, one per campaign per day, instead of storing every viewer.
- **Reports stay under a second.** A 90-day report over 9.9 million rollup rows takes about half a second. See [the measurements](reporting.md#why-postgresql-is-enough-for-now).

## Using it with other video players

`/vast` returns standard VAST 4.2 and allows requests from any website, so any VAST-compatible player can show these ads. It needs a player token. `web/src/player/ad-sdk.ts` is a small player SDK with no dependencies:

```ts
const ad = await requestAd({ serverUrl: '/vast', token, showId, slot: 'PRE_ROLL', country: 'DE', device: 'CTV' });
if (ad) await playAd(videoElement, ad, { onEvent: console.log });
```

## Terms

| Term | Meaning |
|---|---|
| **Impression** | One ad played once to one viewer. |
| **Click-through rate (CTR)** | The share of impressions that were clicked. TV is low because viewers rarely can. |
| **Ads watched to the end** | The share of ads that played to completion. Mid-roll is highest: viewers want the show back. |
| **CPM** | The price per 1,000 impressions. |
| **Creative** | The video ad itself. A campaign can have several, and one is picked at random. |
| **VAST** | The ad industry's standard XML format, which tells a video player what to play and where to report. |
| **Reach** | How many different viewers saw a campaign. |
| **Frequency** | How many times the average viewer saw it. |
| **Second-price auction** | The highest bid wins, but pays only just above the next bid. |
| **Quartile** | The 25%, 50% and 75% points of an ad, used to see where viewers stop watching. |
| **Ad slot** | Pre-roll (before the episode), mid-roll (during) or post-roll (after). |
| **Flight** | The dates a campaign runs. |
| **Impression goal** | The number of impressions the advertiser bought. |
| **Pacing** | Delivery so far compared with an even schedule. Behind means the campaign may miss its goal. |
