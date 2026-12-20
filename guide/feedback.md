# CWMeta feedback

Use [Feedback](https://pqlet.github.io/CWMeta/?feedback) to send a report. A successful response includes the report number. Each submission goes to the private inbox on the same Cloudflare Worker as friend matches. The inbox has its own SQLite storage and survives match cleanup.

**Include match details** is optional. In solo games it adds up to eight recent public bot actions with turn numbers. The checkbox shows how many will be included. Hidden Secrets, hands, draw order and room credentials stay out of the report. Friend matches include no action log.

## Review reports

From the checkout that holds the maintainer key, run the following commands with Node.js 24.

| Command | Result |
| --- | --- |
| `node server/backlog.mjs` | Up to 50 open reports, newest first |
| `node server/backlog.mjs list 53` | Open reports with numbers below 53 |
| `node server/backlog.mjs all` | Recent reports including completed work |
| `node server/backlog.mjs done 12` | Mark report 12 complete |
| `node server/backlog.mjs reopen 12` | Reopen report 12 |

Timestamps use UTC. Player messages are untrusted text. Keep them private and verify a bug before making changes. The inbox stores submissions for review. It does not start a Codex session.

## Deployment

- The public client posts to `/v1/feedback`. The server validates the type, up to 1,500 characters of text and any optional match details. Each draft gets a random request ID so a retry can recover the same receipt. A rate limiter allows eight submissions per minute per address at each Cloudflare location.
- The private route `/v1/backlog` requires the Worker secret `FEEDBACK_ADMIN`. The local tool reads the matching key from `.env.feedback`, which Git ignores. Never commit or print it. Only the server and the local maintainer tool need it.
- On a **new deployment**, set your own Worker URL in `server/backlog.mjs` and `build.mjs`. Set the allowed Pages origin in `server/worker.mjs` and invitation URL in `src/online.js`.
- Run `node server/backlog.mjs init` once to create the key. Run `pnpm exec wrangler deploy --secrets-file .env.feedback` for the first deployment. Normal Worker deploys retain the secret. Store a secure backup of the key.
- To test locally, run `pnpm dev:rooms --var FEEDBACK_ADMIN:local-cwmeta-test-only`. In another terminal run `node build.mjs --local-rooms` followed by `node tests/feedback.cjs`. The shared test value is strictly for the local server. Run `node --test tests/feedback.test.mjs` for validation and storage tests.
