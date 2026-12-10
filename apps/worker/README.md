# InboxBeacon tracking worker

A Cloudflare Worker that serves the tracking image and records open events
in a D1 database.

Status: the open pixel endpoint only. Registering tokens, reading events,
revoking and rate limiting are not built yet, so this is not usable for real
tracking on its own.

## What it stores

| Stored                                     | Not stored                        |
| ------------------------------------------ | --------------------------------- |
| SHA-256 hash of each tracking token        | The token itself                  |
| Event time, kind and a short reason code   | IP address, user agent, location  |
| Token creation, expiry and revocation time | Subject, recipients, message body |

## Endpoint

`GET /o/<token>.gif` always returns the same 1x1 transparent GIF with
`Cache-Control: no-store`, whether or not the token is known. An event is
recorded only for a known token that is not revoked or expired. Repeat
requests within 60 seconds count once. `HEAD` is answered but not recorded.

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

Deploying creates resources in your Cloudflare account. It is not automated
in this repository. Create a D1 database, put its id in `wrangler.jsonc`,
apply the migrations with `--remote`, then run `wrangler deploy`.
