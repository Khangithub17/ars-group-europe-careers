# A.R.S Group — Europe Careers

Responsive recruitment portal and protected administration dashboard, with country-wise European job enquiries, agency directory, candidate enquiry tracking, and persistent database-backed content management.

## Included

- Responsive frontend: home, Europe Jobs, individual country pages, recruitment agency directory, contact, privacy and enquiry tracking.
- Password-protected admin: create/edit/delete/hide jobs, countries and agencies; website content and contact settings; enquiry review, statuses, export.
- Changes save to Cloudflare D1 and visible tabs refresh automatically (about every 30–33 seconds, with backoff on errors); the same browser refreshes immediately after publishing. Public catalog data may be reused for ten seconds per Worker isolate.
- Enquiries and consent persist before email delivery. Optional standalone email notification uses Resend's HTTP API; failed/unconfigured notifications remain queued and a scheduled Worker retry runs every five minutes.
- Current **published** catalog snapshot; no applicant data, production credentials, secret keys or hosted-site identifiers.

## Run locally

Requires Node.js 22.13+ and npm. Install from the committed lockfile:

```sh
npm ci
cp .dev.vars.example .dev.vars
```

Edit the untracked `.dev.vars` file. Set ADMIN_USERNAME, a strong ADMIN_PASSWORD and a unique ADMIN_SESSION_SECRET (generate with `openssl rand -hex 32`). Do **not** commit actual passwords. Local email is optional; leave the provider variables unset during development.

```sh
npm run typecheck
npm run build
npm run db:migrate:local
npm start
```

Open the local URL printed by Wrangler and go to /admin. Use the credentials you configured. Build + local migrations create the actual application and database; do not open an HTML file directly. The local D1 database and any records in it are separate from production.

## Deploy independently (Cloudflare Workers + D1)

GitHub Pages is static-only and cannot run the admin APIs or database. This application uses a Worker and D1; the Hostinger domain can point to the deployed Worker/custom domain. Do not overwrite a working site's DNS until your new deployment is tested.

1. Authenticate Wrangler with your own Cloudflare account using `npx wrangler login`.
2. Create your own D1 database: `npx wrangler d1 create ars-group-europe-careers-db`. Record the returned database UUID.
3. In your shell, set `D1_DATABASE_ID` to the returned UUID and optionally `D1_DATABASE_NAME` and `CLOUDFLARE_WORKER_NAME`. Run `npm run build`. The generated Worker config contains the chosen database ID.
4. Use `npm run db:migrate:remote` to apply versioned migrations. Check the database name/ID before confirming.
5. Set the production variables securely through Cloudflare Workers secrets, e.g.:
   - `npx wrangler secret put ADMIN_USERNAME --config dist/server/wrangler.json`
   - `npx wrangler secret put ADMIN_PASSWORD --config dist/server/wrangler.json`
   - `npx wrangler secret put ADMIN_SESSION_SECRET --config dist/server/wrangler.json`
   - `npx wrangler secret put PUBLIC_SITE_URL --config dist/server/wrangler.json`
   Choose a new strong production password and separate random session key. Set PUBLIC_SITE_URL to your HTTPS website origin.
6. Run `npm run deploy`. Configure the custom domain using Cloudflare's dashboard and preserve your email DNS records.

### Email delivery

For the separate deployment, create a Resend account/API key and verify your sending domain. Securely configure the following Worker secrets using the same Wrangler command:

| Variable | Purpose |
| --- | --- |
| RESEND_API_KEY | Email provider API key |
| EMAIL_FROM | Verified sender address (e.g. ARS Group <notifications@your-domain>) |
| ENQUIRY_NOTIFICATION_EMAIL | Owner's actual notification inbox |
| PUBLIC_SITE_URL | HTTPS origin used in administrative email links |

If these values are not configured, enquiries are still saved and appear as queued in the admin panel. After configuration, the Worker attempts immediate delivery on new form requests and retries pending emails on its five-minute schedule. Provider acceptance is not proof the message reached the inbox; check provider logs and delivery status. Do not reuse the original hosted site's automatic Gmail notification system for the standalone deployment; the original live site has not been changed.

## Verification

`npm run typecheck` checks the TS code. `npm run build` generates the deployable Worker and client bundle. `npm run db:migrate:local` applies schema migrations and `npm test` runs the isolated Worker/D1 smoke test. The smoke test uses fake credentials and mock candidate details only and does not send email or touch production.

This repository deliberately excludes live D1 enquiry records, local runtime state, provider secrets and production passwords. Store backups privately. The agency list is a research directory, not a sponsorship or licensing guarantee.

The source for this independent hosting copy is adapted from the published ARS Group portal; the original hosted site remains separate.

## CV registration and recruitment terms

The current list covers the ten destinations supplied by A.R.S Group. Salary ranges are indicative, and enquiry listings do not imply confirmed sponsorship, a specific employer or guaranteed placements. Older listings remain hidden for administrative review. About Us, recruitment fee notice, recruitment terms and future-opportunity section copy can be changed under **Website settings**. The form records explicit terms acknowledgement, consent and future contact preference.

Job enquiries may include a PDF or DOCX resume; the home page's future-opportunities CV form requires a resume. Maximum file size is 3 MB. The file is stored privately in D1 in small chunks in a transaction with the enquiry; attachments are not published and are downloadable only using an authenticated admin session. The admin Enquiries tab loads 25 records per server page, supports search and attachment/type filters across all records, exports matching records in batches, downloads a CV and deletes an enquiry with its file. File signatures are checked but this is not malware scanning; use a trusted document viewer and follow applicable privacy/retention requirements. CV download is a forced attachment, not an inline preview. Email notifications contain metadata, not the CV itself. Monitor D1 storage usage as CV volume grows.

Run the new D1 migration with `npm run db:migrate:remote` before deploying. The configured Workers Builds deploy command should be `npm run db:migrate:remote && npm run deploy`.

## Free-plan performance and backups

- Keep Workers Free, D1 and the existing email setup. No R2 subscription or paid product is required by this update. Direct static assets continue to use asset routing; normal Worker quota still applies to dynamic requests.
- Public catalog cache contains only published content. New pages receive server-rendered content immediately; periodic refresh is paused in background tabs, staggered across visitors, and slowed when requests fail. Other devices may take approximately 40–45 seconds to see a published change. Enquiry validation always reads the authoritative D1 catalog. The cache is per-isolate and its hit rate is not guaranteed.
- Enquiries are saved before email. A honeypot rejects basic bot submissions, and server-side HMAC-based counters limit 40 enquiries per connection per ten minutes and 10 CV uploads per connection per half hour. Shared networks may hit these limits. Cron cleans old counters; provider throttling leaves email queued. These protections are not a substitute for a dedicated bot challenge.
- D1 Free includes automatic Time Travel recovery for production-version databases (seven-day history; no activation or extra fee). This is point-in-time recovery, not an independent permanent backup. Keep periodic encrypted offline exports in an approved private location, never in this public repository. Admin CSV export contains confidential candidate data and excludes actual CV binaries.
- Monitor Workers metrics and D1 usage in the Cloudflare dashboard. The current 500 MB single D1 database limit still applies; CV storage is unchanged. Do not enable R2 or other usage-billed services unless the account owner approves billing.

### Admin password changes

Sign in at `/admin`, open **Account security**, and enter the current password, new password (12–128 characters), and confirmation. Successful rotation invalidates all previous login sessions and requires a new login. The configured username does not change. The Cloudflare `ADMIN_PASSWORD` secret is used only until the first rotation; after rotation the private D1 credential takes precedence. Do not change that secret expecting it to override a rotated password. The persisted credential is salted, secret-peppered and hashed, with online rate limits; it is not returned via the public catalog or website settings. The pepper is purpose-separated from the session HMAC and uses `ADMIN_SESSION_SECRET` (keep it randomly generated and confidential).

If the administrator forgets the password (or the signing secret needs replacing), an authorized Cloudflare account owner can restore access by setting a fresh strong `ADMIN_PASSWORD` and a fresh random `ADMIN_SESSION_SECRET` using Worker secrets, then deleting **only** the reserved credential row using D1: `DELETE FROM site_content WHERE key='__private_admin_credential_v1';`. Do not delete site content, candidate records, or the database. Sign in immediately and rotate to a new password; never place credentials in GitHub or logs.


### Enquiry filters

Open **Enquiries** in the admin dashboard. Filter by job role, country, existing follow-up status, enquiry type, CV attachment and dates (calendar days in the administrator’s local time zone). The matching count is the total across all pages, and CSV export uses the same filters across every page. Role choices combine existing listings with saved application job titles, including old or deleted listings. Common title variants such as Delivery worker/driver, Electrician and MIG/TIG Welder are grouped; different roles such as Sushi Chef and Assistant Sushi Chef remain separate. The numbers next to job roles are all-time totals; the matching count reflects all selected filters. An enquiry without a specific role is not guessed from the candidate’s message. Role choices refresh when opening or refreshing Enquiries. No candidate records are rewritten. The Cloudflare build runs an isolated D1 endpoint test before deployment.


### One-off 2027 New Year greeting

Public pages only display a silent, skippable 4.8-second fireworks greeting once per browser session. Reduced-motion users see a static greeting. The server and browser use a fixed expiry of **2027-01-02 18:30 UTC (midnight entering 3 January, India time)**. It never recurs automatically in subsequent years. The public footer renders at least 2027 and advances at each subsequent India-time New Year.
