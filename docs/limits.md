# Known limits

This is a working demonstration, not a system that has run under real load.

- Videos are stored on local disk and streamed by the app, with no CDN or adaptive quality. The storage layer is ready for cloud storage.
- The demo player takes its country and device from a menu, where a real service would detect them.
- Forecasts are tested against generated history, and the reach estimate hasn't been checked against real viewers. See [how forecasts work](forecasting.md).
- Schedules and daily limits use one platform time zone, set by `PLATFORM_TIMEZONE`.
- A reserved ad that never plays is only returned after its campaign has been quiet for two minutes, so a campaign near its limit can briefly under-deliver.
- Dashboard totals lag slightly behind live traffic, because events pass through the queue first.
- `/ad-decision` and `/events` share one API key, which suits a trusted ad server.
- In German, text written by the server stays in English: error messages, alert messages, delivery check findings and AI answers. The demo streaming site is English only.
- Deleted data stays in older backups until they're pruned. See [privacy limits](privacy.md#limits).
- Sign-ups, invitations, reports and alerts need `SMTP_URL` for real email; without it, messages stay in the local mailbox.
- Database queries aren't traced one by one, and the ApiDown alert can't be emailed through the API that's down. See [the operations guide](operations.md).
- Reach is an estimate, usually within 1 to 2%, and alert thresholds are the same for every campaign. See [how reporting and alerts work](reporting.md#limits).
- Card payments need the runner's own Stripe account; the webhook was only tested against a local stand-in. The VAT rules cover a seller in Germany selling to businesses. See [the billing limits](billing.md#limits).
- The AI assistant was tested end to end with a small local model, which answers "why is this campaign behind?" correctly but makes poor suggestions and drafts. Claude was tested only against a stand-in server, not the live API. See [the AI assistant's limits](ai.md#limits).
