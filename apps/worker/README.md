# InboxBeacon tracking worker

A Cloudflare Worker that serves the tracking image and records open events
in a D1 database.

Status: all planned endpoints and rate limiting are in place. A hosted copy
runs at `https://api.inboxbeacon.app`, and also at its original address,
`https://inboxbeacon-worker.imtiazepu-official.workers.dev`, which stays on
for emails already sent and older extension builds.

One worker serves every user. Each user is an installation with its own
credential, and can only read, revoke or delete its own tokens and events.
Anyone can also deploy their own copy and point the extension at it.

## What it stores

| Stored                                       | Not stored                        |
| -------------------------------------------- | --------------------------------- |
| SHA-256 hash of each tracking token          | The token itself                  |
| Event time, kind and a short reason code     | IP address, user agent, location  |
| Token creation, expiry and revocation time   | Subject, recipients, message body |
| SHA-256 hash of each installation credential | The credential itself             |

## Endpoints

### `GET /o/<token>.gif`

Always returns the same 1x1 transparent GIF with `Cache-Control: no-store`,
whether or not the token is known. An event is recorded only for a known
token that is not revoked or expired. Repeat requests within 60 seconds count
once. `HEAD` is answered but not recorded.

### `POST /v1/installations`

Creates an installation and returns `{ "id", "credential" }`. The credential
is returned once and stored only as a hash, so it cannot be recovered. Keep
it in the extension's local storage.

This endpoint needs no credential, so it is rate limited per client address.

### `POST /v1/tokens`

Requires `Authorization: Bearer <credential>`.

```json
{ "tokenHashes": ["<sha-256 hex of a token>"], "expiresInDays": 90 }
```

The client generates each token (22 to 64 URL-safe characters, random) and
sends only its SHA-256 hash, so the server does not see a token until its
image is requested. `expiresInDays` is 30, 90 or 180. At most 100 hashes and
16 KB per request. Hashes that already exist are left untouched. Returns
`{ "registered", "expiresAt" }`.

### `GET /v1/events`

Requires `Authorization: Bearer <credential>`. Returns events recorded for
that installation's tokens, oldest first. An installation never sees another
installation's events.

| Query   | Meaning                                         |
| ------- | ----------------------------------------------- |
| `after` | Return events with an id above this. Default 0. |
| `limit` | Events per page, 1 to 500. Default 100.         |

```json
{
  "events": [{ "id": 12, "tokenHash": "<sha-256 hex>", "at": 1800000000000, "kind": "detected", "reason": null }],
  "next": 12,
  "more": false
}
```

Store `next` and pass it as `after` to fetch only new events. The client
matches `tokenHash` to an email using its own local records.

### `POST /v1/tokens/revoke` and `POST /v1/tokens/delete`

Both require `Authorization: Bearer <credential>` and take one of:

```json
{ "tokenHashes": ["<sha-256 hex>"] }
```

```json
{ "all": true }
```

Revoke marks tokens as revoked: later image requests are ignored and events
already recorded are kept. Returns `{ "revoked" }`, the number newly revoked.

Delete removes the tokens and every event recorded for them. It cannot be
undone. Returns `{ "deleted" }`, the number of tokens removed.

Only the calling installation's tokens are affected. Hashes that belong to
another installation are ignored. At most 100 hashes per request.

## Rate limits

Limits use Cloudflare's Workers Rate Limiting binding, configured in
`wrangler.jsonc`. They are counted per Cloudflare location, so they are
approximate. A limited request gets `429` with `Retry-After: 60`.

| What                     | Limit          | Counted per                        |
| ------------------------ | -------------- | ---------------------------------- |
| `POST /v1/installations` | 10 per minute  | Client address, hashed             |
| Every authenticated call | 120 per minute | Installation                       |
| `GET /o/<token>.gif`     | Not limited    | An email must always get its image |

The client address is hashed and used only as the counter key for creating
installations. It is not written to the database or to logs. Several people
behind one shared address share that allowance.

Both bindings are optional. Without them the worker runs with no limits,
and if the limiter itself fails the request is allowed.

## Detected or possibly automated

A request is recorded as a possible automated open when its user agent is
missing or belongs to a known scanner or scripted client, or when it arrives
within 10 seconds of the token being registered. Everything else is a
detected open.

Known limit: Apple Mail Privacy Protection fetches images through relays with
an ordinary user agent, so a pre-fetch that happens later than 10 seconds
after sending is recorded as a detected open. A detected open is a signal
that the image was requested, not proof that a person read the email.

## Run locally

These commands use a local database on your machine and do not need a
Cloudflare account.

```bash
npm install
npm test -w @inboxbeacon/worker
cd apps/worker
npx wrangler d1 migrations apply inboxbeacon --local
npx wrangler dev --local
```

## Deploying

### The hosted worker

Cloudflare Workers Builds is connected to this repository. When `main`
changes, it runs:

```bash
npm run deploy -w @inboxbeacon/worker
```

which applies any new database migrations and then deploys. A build starts
only when files under `apps/worker` or `package-lock.json` change, so
dashboard and documentation changes elsewhere do not redeploy the worker. Preview builds
for other branches are off, because a preview would run unreviewed code
against the live database.

### Your own copy

Deploying creates resources in your Cloudflare account.

1. `npx wrangler d1 create inboxbeacon`, then put the printed id in
   `database_id` in `wrangler.jsonc`.
2. If the `namespace_id` values under `ratelimits` are already used in your
   account, change them to any unused positive integers.
3. From `apps/worker`, run `npm run deploy`.
4. Point the extension at your worker's URL.
