# NEZA ENZO · AgencyOS

AgencyOS is being upgraded from a browser-only prototype into a full-stack agency operations workspace for NEZA ENZO.

## Current cloud build

- **Secure sign-in:** Better Auth email/password sessions.
- **Cloud database:** PostgreSQL through Drizzle ORM. Neon is a suitable hosted PostgreSQL option.
- **Client CRM:** client directory, contacts and notes.
- **Lead pipeline:** lead records, estimated values and follow-up dates.
- **Projects and tasks:** client-linked projects, task priorities and due dates.
- **Invoices:** create invoices, generate downloadable/printable PDFs, and manually mark payments received. Marking an invoice paid records income once.
- **Proposals:** save proposal drafts with scope, price and validity.
- **Financial tracker:** income, expenses and net cash movement from recorded transactions.
- **Client portal:** one-time, expiring invitation links to a read-only client project/invoice view. The owner creates and shares the invite manually.
- **WhatsApp Cloud API:** authenticated send endpoint for messages initiated by the signed-in owner. Meta credentials and WhatsApp Business setup are required.
- **ENZO AI:** AI SDK ToolLoopAgent connected to the owner's workspace. It can inspect records, create leads, draft proposals and create internal tasks.
- **Background work:** scheduled agent tasks are stored in PostgreSQL and processed by protected Vercel Cron routes. Daily reports are saved as in-app notifications.

## Important boundaries

- This branch is a cloud-app foundation, not a deployed production service yet.
- The AI model is real when an AI Gateway key/OIDC connection and a valid `AI_MODEL` are configured. No model API key is included in this repository.
- Background tasks run only when the deployed cron endpoint is invoked. The included schedule is daily and is not an always-on worker. More frequent schedules require a hosting plan/provider that supports them.
- WhatsApp messages are only sent after a signed-in user explicitly presses Send. The AI agent is not allowed to send external messages or make financial commitments by itself.
- Client portal invitations are single-use links that expire after seven days. They are not yet email-delivered; the owner copies and shares the link.
- Invoice payments are recorded manually. No card, bank, Mobile Money or payment-gateway integration is configured.
- Revenue and profit reports reflect entries recorded in AgencyOS; they are not bank-reconciled accounts or tax filings.
- Do not store payment-card data, passwords for other services, or highly sensitive client information.

## Setup

1. Create a hosted PostgreSQL database (for example, a Neon PostgreSQL database) and copy its connection string.
2. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET` (at least 32 random characters)
   - `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`
   - `AI_GATEWAY_API_KEY` and `AI_MODEL`
   - `CRON_SECRET`
   - WhatsApp variables only if you have completed Meta WhatsApp Business setup.
3. Install dependencies with `npm install`.
4. For a new database, apply the schema with `npm run db:push`. For subsequent production schema changes, use `npm run db:generate` and `npm run db:migrate`.
5. Start locally with `npm run dev`.
6. Deploy the `agencyos-cloud-v1` branch to Vercel or another compatible Next.js host, and add the same environment variables in the hosting dashboard.

## Environment variables

See `.env.example`. Never commit `.env.local`, database URLs, API tokens, signing secrets or WhatsApp credentials.

## Technology

Next.js App Router · TypeScript · PostgreSQL · Drizzle ORM · Better Auth · Vercel AI SDK ToolLoopAgent · Vercel AI Gateway · PDF-lib · WhatsApp Cloud API.

## Deployment and commercial use

Vercel Hobby is restricted to non-commercial personal use. Since AgencyOS is intended to support a business, choose a hosting plan whose terms permit commercial use before running it for client work. Check the current provider limits for cron frequency, function duration and database usage.
