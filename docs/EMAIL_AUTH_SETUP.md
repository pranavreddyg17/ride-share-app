# KineticYouth email sign-in

The user requested real parent/driver/organization accounts using KineticYouth email sign-in, with no ChatGPT account requirement. They selected Supabase organization `pranavreddyg17'` and confirmed they have no email provider or sending domain yet.

## Prepared and hosted

- Application: https://kinetic-youth.realestatedealpipeline.workers.dev
- Login: https://kinetic-youth.realestatedealpipeline.workers.dev/login
- Cloudflare Worker: `kinetic-youth`, under the user's existing connected account. Its temporary workers.dev subdomain comes from that account; no account-wide subdomain was changed.
- D1 database: `kinetic-youth-email` (`7e0dc79c-b2d4-4ec3-922a-4a7d283c0a27`), with the existing four ordered migrations applied.
- Separate Supabase project: `KineticYouth` (`lnijdnayfmavfyzacfff`), region `us-east-2`. The paused project named `tax` was not modified. The new project's security/performance/health checks returned no issues.
- Only a publishable Supabase key is used. It is configured through the Worker secret controls; no service-role key or database password is embedded in the app.
- The original website stays public. Its app-entry routes use `KY_EMAIL_APP_ORIGIN` to redirect to the standalone app, keeping the old public link usable without a ChatGPT sign-in flow.

## Remaining activation steps

Email sign-in is deliberately pending (`KY_EMAIL_SIGN_IN_READY=false`), rather than displaying a successful login or sending links that cannot complete.

1. Sign in to the [project's URL Configuration](https://supabase.com/dashboard/project/lnijdnayfmavfyzacfff/auth/url-configuration). The current connector can create/read projects but does not expose an Auth configuration update operation; the browser dashboard requires owner sign-in.
2. Set the Site URL to `https://kinetic-youth.realestatedealpipeline.workers.dev`.
3. Add `https://kinetic-youth.realestatedealpipeline.workers.dev/auth/callback**` to redirect URLs. The application validates the final next path and blocks external and authentication-loop destinations.
4. Configure a transactional email sender in [Authentication > Emails > SMTP Settings](https://supabase.com/dashboard/project/lnijdnayfmavfyzacfff/auth/smtp), using the owner's chosen provider. Brand the sender as KineticYouth. Keep confirmation and email identity verification enabled.
5. Retain the default confirmation/magic-link URL template for the PKCE callback, or configure a corresponding template deliberately. Do not replace the link with an OTP-only template unless the UI is updated to accept the code.
6. Test delivery, opening the link in the same browser, account approval, sign-out, expiry, and refresh on real devices. Then set `KY_EMAIL_SIGN_IN_READY=true` and redeploy. Until then, the login page says email sign-in will open soon and links to Contact.

Supabase's default sender only sends to project-team email addresses and is limited to two emails per hour. It cannot provide public account email delivery. The provider and sender setup is a real launch dependency, not a software switch to bypass. See [Supabase SMTP guidance](https://supabase.com/docs/guides/auth/auth-smtp).

A custom website domain is optional for this temporary deployment. A verified sending identity is still required by the chosen email delivery provider. No domain was purchased or email-provider account enrolled during this task.

## Account and safety behavior

The sign-in form requests a one-time email link through the official Supabase SSR client, with PKCE and HttpOnly SameSite cookies. Authentication callbacks verify the provider's response. Middleware refreshes provider sessions and returns the updated cookies and no-store headers to both the current request and browser. Sign-out is a same-origin POST.

Every API command still checks coordinator-approved membership and its linked record. Email confirmation is required; a claimed email, editable user metadata, role header, or ChatGPT identity header cannot create access in the standalone deployment. Self-signup alone does not approve a driver or grant live pilot access. Verified new users can explore isolated fictional practice data after email sign-in is activated.

The original Sites database was inspected before this cutover. It had zero members, inquiries, or pilot ride/register records. Its existing 41 records were fictional practice data. These remain isolated in the original database. No live participant bindings needed to be transferred. If moving a future populated deployment, explicitly migrate records and rotate/rebind approved identity grants; do not silently overwrite bound account IDs.

## Runtime values and deployment

Standalone runtime values:

- `KY_AUTH_PROVIDER=supabase`
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
- `KY_PUBLIC_ORIGIN` set to the actual standalone HTTPS origin
- `KY_BOOTSTRAP_ADMIN_EMAIL` set through secret controls to the verified owner
- `KY_EMAIL_SIGN_IN_READY=false` until provider setup and delivery are verified

Build and deploy from this repository:

```sh
KY_DEPLOY_TARGET=standalone npm run build
node node_modules/wrangler/bin/wrangler.js deploy --config dist/server/wrangler.json
```

Set/update runtime secrets through Cloudflare controls or `node scripts/configure-worker-secrets.mjs dist/server/wrangler.json`. The helper consumes one JSON object through hidden stdin and does not save credential values. Never put real secrets in commands, repository files, logs, or chat.

A default build preserves the legacy Sites integration and uses `.openai/hosting.json`. Keep its `KY_EMAIL_APP_ORIGIN` pointed to the tested standalone app. Do not deploy Supabase identity behind the legacy Sites identity gateway.

## Validation

- TypeScript check and both framework build targets passed.
- 32 unit tests passed, including return-path validation, confirmed-email policy, and session-cookie detection.
- All 494 existing compiled Worker/business assertions passed against a fresh isolated local D1 database. These use simulated trusted gateway identities strictly in the loopback test environment.
- 19 additional email-auth integration checks passed using a loopback fake Supabase provider. They cover PKCE/cookie transport, provider-verified identity, role and membership isolation, refresh persistence, edited/invalid cookies, unconfirmed email, callbacks, CSRF boundaries, and sign-out. No real sign-in emails were sent by the tests.
- The hosted email page responds with HTTP 200 and contains no ChatGPT sign-in link. Anonymous and forged-header requests to pilot data return HTTP 401. Sending sign-in email returns an explicit HTTP 503 setup response while activation is pending.
- Production dependency audit reports zero known advisories. Live email delivery and real-provider session completion remain unverified until the remaining setup is finished.
