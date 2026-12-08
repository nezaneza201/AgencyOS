# NEZA ENZO · AgencyOS

AgencyOS is the cloud operations workspace for NEZA ENZO. This branch prepares the existing Next.js application for a zero-charge hosting setup using Cloudflare Workers and Supabase Free.

## Application features

- Better Auth email/password authentication.
- PostgreSQL data through Drizzle ORM.
- Client CRM and lead pipeline.
- Projects, tasks, due dates and priorities.
- Invoices with PDF generation and manually recorded payments.
- Proposal drafts and financial tracking.
- Read-only client portal with expiring invitation links.
- WhatsApp Cloud API integration for owner notifications and manually initiated client messages.
- ENZO AI using Cloudflare Workers AI, with tools for workspace summaries, lead creation, internal tasks and proposal drafts.
- Protected background task processing and daily owner reports.

## Zero-charge hosting architecture

- **Cloudflare Workers Free:** Next.js application runtime and public `workers.dev` URL.
- **Cloudflare Workers AI Free allocation:** ENZO inference, limited to the published daily free allowance. Requests stop working when the free allowance is exhausted; this setup must not be upgraded to a paid plan.
- **Supabase Free:** hosted PostgreSQL database. Free projects can pause after a period of low activity and have storage/compute limits.
- **GitHub Free:** source control and deployment workflow.

No custom domain is required. The Cloudflare `workers.dev` address is sufficient.

Zero-charge means staying on the Free plans and accepting their limits. Do not enable paid upgrades, paid add-ons, paid model fallbacks, or paid WhatsApp messaging. AI usage is capped by Cloudflare's free allocation; it is not unlimited.

## Cloudflare application setup

1. Create a Cloudflare account and enable Workers.
2. Connect this GitHub repository to Cloudflare Workers Builds, using the `cloudflare-zero-cost` branch for the first deployment.
3. Configure the build command as `npm run preview` only for local preview; for Workers Builds use the Cloudflare OpenNext build flow documented by Cloudflare. The project deployment command is `npm run deploy`.
4. Add the required environment variables and secrets in the Cloudflare Worker settings:
   - `DATABASE_URL`: Supabase PostgreSQL session-pooler connection string.
   - `BETTER_AUTH_SECRET`: a unique random secret of at least 32 characters.
   - `BETTER_AUTH_URL`: the deployed Worker URL.
   - `NEXT_PUBLIC_APP_URL`: the same deployed Worker URL.
   - `CRON_SECRET`: a separate long random secret.
   - `AI_MODEL`: optional; defaults to `@cf/zai-org/glm-4.7-flash`.
5. Keep the account on the Free plan. Do not add a payment method or enable paid usage if the requirement is strictly zero charge.

## Database setup

1. Create a Supabase project on the Free plan.
2. In Project Settings → Database, copy the PostgreSQL **Session pooler** connection string.
3. Set it as the `DATABASE_URL` secret for the Cloudflare Worker.
4. Apply the schema from a trusted local development environment using:
   ```sh
   npm install
   npm run db:push
   ```
   Use the same Supabase connection string locally as `DATABASE_URL`. Never commit it to GitHub.

Supabase Free projects may pause after a week of insufficient database activity. Restore them from the Supabase dashboard if that happens.

## Local development

```sh
npm install
cp .env.example .env.local
npm run dev
```

For a Cloudflare Workers runtime preview:

```sh
npm run preview
```

For deployment after authenticating Wrangler to the Cloudflare account:

```sh
npm run deploy
```

## Scheduled ENZO tasks

The separate Worker in `workers/cron` invokes the app's protected task endpoints:

- Every five minutes: process up to five queued safe internal ENZO tasks.
- Daily at 06:05 UTC: create the owner's daily workspace report.

After the main application is deployed, set `APP_URL` and `CRON_SECRET` as secrets on the scheduled Worker, then deploy it:

```sh
npx wrangler secret put APP_URL --config workers/cron/wrangler.jsonc
npx wrangler secret put CRON_SECRET --config workers/cron/wrangler.jsonc
npm run deploy:cron
```

The scheduled Worker is independent of the user's computer and does not need a local machine to remain online.

## Security and autonomy boundaries

- ENZO may inspect the owner's workspace, create internal tasks/leads and draft proposals.
- ENZO does not send client messages, invoices, payment requests, public posts or make financial commitments autonomously.
- Owner-facing WhatsApp alerts are optional and require Meta credentials and an approved template. Meta messaging may not be free.
- Never commit database URLs, authentication secrets, AI credentials or WhatsApp tokens.
- Use unique strong secrets and keep all Cloudflare and Supabase resources on their Free plans.

## Technology

Next.js 16 · TypeScript · PostgreSQL · Drizzle ORM · Better Auth · AI SDK 6 · Cloudflare Workers AI · OpenNext · Cloudflare Workers · Supabase · PDF-lib · WhatsApp Cloud API.
