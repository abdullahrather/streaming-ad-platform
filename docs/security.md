# How it stays secure

- **Passwords** are hashed with bcrypt. Sign-in, sign-up and password reset respond the same way whether or not an account exists.
- **Sessions** use a 15-minute access token held in memory, and a rotating refresh token in an httpOnly cookie. Reusing an old refresh token ends the session.
- **Two-factor sign-in** locks for 15 minutes after five wrong codes, counted per account, and emails the owner.
- **Uploads** are treated as untrusted: FFmpeg is limited to local files and runs without a shell, and the original is deleted after conversion.
- **Players use 15-minute tokens.** A publisher's server exchanges its secret key for one with `POST /player-tokens`, so the key never reaches a device.
- **Invalid traffic is filtered.** Bots, viewers requesting too many ads, and ads finished impossibly fast are removed from results and reported on the campaign's page.
- **Player events** use signed links from the VAST response, so players hold no secret and can't report on another campaign.
- **Permissions** are checked against the database on every request, so sign-outs, suspensions and role changes apply immediately.
- **Rate limits** cap sign-in attempts, AI questions, player requests and dashboard API calls from one address (`DASHBOARD_RATE_LIMIT`, 600 a minute by default).
- **Suspending an organisation** stops its ads within seconds, as well as signing its members out.
- **Secrets** are never stored in plain text: email links and recovery codes are hashed, and two-factor secrets are encrypted.
- **Scanned in CI:** CodeQL checks the code, pull requests that add a vulnerable package fail, and `npm audit` checks both packages. GitHub's secret scanning blocks pushed keys.
