# What it does

What the dashboard offers advertisers and the people who run the platform. The companies, shows and viewers in the pictures are made up.

## Campaign controls

| Control | What it does |
|---|---|
| **Forecast** | Shows expected impressions and reach as you build a campaign, then tracks delivery against it |
| **Frequency cap** | Limits how many times one viewer sees a campaign in a day |
| **Schedule** | Runs ads at chosen times of day and on chosen days |
| **Pacing** | Spreads delivery evenly, spends as fast as possible, or aims for a daily target |
| **Daily budget** | Stops spending for the day at a set amount |
| **Audiences** | Targets people by what they watch, only if they consented |
| **Competitive separation** | Keeps brands in the same category out of the same ad break, and never plays one campaign twice in a break |
| **A/B tests** | Splits delivery between ads and only names a winner at 95% confidence |
| **Auctions** | Bids for traffic guaranteed campaigns don't need, paying just above the next bid. Bids under `AUCTION_FLOOR_CPM_CENTS` don't compete |

These limits are checked in the same atomic step that reserves the ad, so they hold under concurrent traffic. See [how forecasts work](forecasting.md).

![One campaign with delivery, trends and breakdowns](images/campaign-dark.png)

![The campaign form with its live forecast](images/campaign-form.png)

![Two ads compared, with a confident winner](images/ab-test.png)

## Reports and alerts

| Feature | What it does |
|---|---|
| **Reach and frequency** | Counts different viewers for any period, and how often the average viewer saw the ad |
| **Period comparison** | Every headline number shows its change against the previous period of the same length |
| **Campaign comparison** | Puts two to four campaigns side by side, on one chart and one table |
| **Drop-off** | Shows where viewers stop watching, by ad slot, device or show |
| **Report builder** | Groups by day, campaign, slot, country, device or show, with chosen columns, and downloads as CSV or PDF |
| **Scheduled reports** | Emails a saved report every day or week, with a summary, open alerts and both files attached |
| **Alerts** | Watches for delivery falling behind, budget running out early and sudden drops, and emails once when one starts |

The demo opens real alerts on its own data within seconds of starting: two campaigns are behind schedule. See [how reporting and alerts work](reporting.md), including why PostgreSQL is still enough.

![Three campaigns compared side by side, with reach and frequency](images/compare.png)

![A saved weekly report with its preview and email schedule](images/reports.png)

## Delivery check and AI assistant

Every campaign page has a **delivery check** that says whether the campaign will reach its goal and what holds it back: being paused, having no approved ad, too little matching traffic, the budget, a daily limit or the frequency cap. It's worked out from the campaign's data and the forecast, with no AI.

The **AI assistant** is optional and off by default. A platform admin turns it on from the **Assistant** page with Claude (their own API key), any OpenAI-compatible API, or a free local model through [Ollama](https://ollama.com) with no key and no data leaving the machine. The page tests the connection, finds Ollama and downloads models through it, and applies changes with no restart. Keys are stored encrypted and never sent back to the browser. `AI_PROVIDER` in `.env` also works and takes priority.

| Feature | What it does |
|---|---|
| **Questions** | Answers questions like "why is this campaign behind?" in plain language, using read-only tools that see only what the person asking can see |
| **Suggested changes** | Proposes setting changes with the numbers behind them. Nothing changes until an owner or manager approves, and an approval is refused if the campaign changed since |
| **Draft from a brief** | Turns a written brief into a filled-in campaign form to check and save, listing every value it assumed |
| **Alert explanations** | Adds a short "why" to new alerts and their emails |
| **Weekly summaries** | Adds "what changed and why" to scheduled report emails |
| **Ad checks** | Gives reviewers a first look at each new ad's poster frame. Advice only: a person still approves every ad |

See [how the AI assistant works](ai.md), including what it can see, how changes are approved, and how it was tested.

![Why a campaign is behind, worked out with no AI, and a suggested change waiting for approval](images/delivery-check.png)

![The assistant answering why a campaign is behind, from the campaign's own data](images/assistant.png)

![Turning the assistant on from the dashboard, with the local Ollama found and its model chosen](images/ai-settings.png)

## Billing

Campaigns are paid from a prepaid balance, so the platform never delivers ads nobody has paid for.

| Feature | What it does |
|---|---|
| **Prepaid balance** | Each organisation's money, kept as a ledger of credits and charges that is never edited |
| **Holds** | A running campaign holds its unspent budget. Starting, resuming or raising a budget needs that much to be available |
| **Invoices** | Each campaign is invoiced once, for what it really cost, about an hour after it ends. Numbered with no gaps, paid from the balance, and emailed as a PDF |
| **Publisher revenue** | What the platform earned from the ads it showed, by show, advertiser and ad slot, with eCPM |
| **EU VAT** | 19% for German customers, the reverse charge for EU businesses whose VAT ID the EU's VIES service confirms, and none outside the EU |
| **Currencies** | Each organisation pays and is invoiced in its own currency, at the European Central Bank's daily rate, while prices and the balance stay in euros |
| **Card payments** | Optional, through Stripe Checkout with the runner's own account. Credited once, by webhook or when the payer comes back |
| **Plans** | Starter, Growth and Enterprise limit running campaigns, team members and scheduled reports |

Platform admins add credit, for example when a bank transfer arrives, and set plans. Ad decisions never check the balance: budgets are already hard limits, and the balance covers every running budget. See [how billing works](billing.md).

![The balance, what running campaigns hold, and what is available](images/billing.png)

![Plan usage, adding credit, and billing details that decide the VAT and currency](images/billing-details.png)

![What the platform earned, by show and advertiser](images/revenue.png)

## Accounts and teams

Each company is an organisation with its own private campaigns and team. A person can belong to several and switch between them.

| Role | Can do |
|---|---|
| **Owner** | Everything below, plus invite people, change roles and remove members |
| **Manager** | Create and change campaigns, save and schedule reports, and see team activity |
| **Analyst** | View campaigns, and run and download reports |

The platform also has a **sign-up flow** with email confirmation, **password reset**, **two-factor login** with an authenticator app and recovery codes, a list of **signed-in devices**, an **activity log** of who changed what, and an **admin console** for suspending people or organisations.

Emails appear in the **local mailbox** at `/#/mailbox`, so all of this works with no mail server. To send real email, set `SMTP_URL` in `.env`.

The dashboard is in **English and German**. It follows the browser's language until someone picks one from the header or the sign-in page, and numbers, money and dates follow it too.

![Team members, roles and invitations](images/team.png)

![Users, organisations and platform activity](images/admin.png)

## Privacy

Viewers' interest profiles exist only with their consent, and withdrawing it deletes the profile. Viewers can download or delete everything held about them, and so can dashboard users from the **Account** page, where they can also delete their account. Old sign-ins, links, invitations and IP addresses are deleted on a schedule. See [privacy and GDPR](privacy.md). Viewing profiles exist only for viewers who consented. They expire after 90 days, and a viewer can delete theirs at any time.
