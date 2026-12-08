# AgencyOS scheduled worker

This separate Cloudflare Worker invokes the protected AgencyOS endpoints. It does not contain database credentials or AI-provider credentials.

## Configure secrets

After deploying the main AgencyOS Worker, set:

- `APP_URL`: the public `https://...` URL of the main AgencyOS Worker.
- `CRON_SECRET`: the exact same high-entropy value configured on the main AgencyOS Worker.

Set both as Worker secrets in the Cloudflare dashboard or with Wrangler:

```sh
npx wrangler secret put APP_URL --config workers/cron/wrangler.jsonc
npx wrangler secret put CRON_SECRET --config workers/cron/wrangler.jsonc
```

## Deploy

```sh
npx wrangler deploy --config workers/cron/wrangler.jsonc
```

Schedules are UTC:

- Every five minutes: safe internal ENZO tasks.
- Daily at 06:05 UTC: owner workspace report.

The main application must be deployed and its protected routes configured before enabling this Worker.
