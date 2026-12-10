---
title: Deploy your own server
description: The tracking server is a Cloudflare Worker with a D1 database. You can run your own copy on Cloudflare's free tier.
---

## Before you start

You need a Cloudflare account, Node.js 22 or later and a clone of the repository. Deploying creates a Worker and a D1 database in your Cloudflare account.

## Deploy

1. In `apps/worker`, run `npx wrangler d1 create inboxbeacon` and put the printed id in `database_id` in `wrangler.jsonc`.
2. If the `namespace_id` values under `ratelimits` are already used in your account, change them to any unused positive integers.
3. From `apps/worker`, run `npm run deploy`. It applies the database migrations, then deploys the Worker.

Wrangler prints your Worker's address, ending in `workers.dev`. You can also add a custom domain in the Cloudflare dashboard.

## Try it locally first

To run the Worker on your computer with a local database, no Cloudflare account needed:

```
cd apps/worker
npx wrangler d1 migrations apply inboxbeacon --local
npx wrangler dev --local
```

The full endpoint reference is in [apps/worker/README.md](https://github.com/MatrixLab-io/inboxbeacon/blob/main/apps/worker/README.md).

## Next

[Point the extension at it](/docs/point-the-extension-at-it/).
