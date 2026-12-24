# KineticYouth MVP handoff

> Email sign-in update: [EMAIL_AUTH_SETUP.md](EMAIL_AUTH_SETUP.md) supersedes the original ChatGPT sign-in instructions below. The new standalone KineticYouth email page is hosted, with public email delivery pending sender setup.

The supplied GitHub application is the base of this MVP. It retains React/Vinext, Cloudflare Workers, and D1 rather than migrating the existing backend to Supabase. Hosting is through the Sites plugin. No paid provider was enrolled and no donor card information is collected.

## Scope and source material

The four referenced PDF/DOCX files were absent at the supplied Downloads paths during this session. No file contents were available to review. Implementation follows the requirements pasted into the chat and the repository's existing behavior. Reconcile the actual documents before claiming full document compliance. No impact totals, EIN, donation account, partner commitments, or tax status have been invented.

## What is available

- Public Home, How It Works, Safety, About, FAQ, Contact, Donate, and Privacy pages. Donate appears throughout the public navigation/footer. Phone and desktop layouts are supported.
- An FAQ search helper using the ten published answers. It is explicitly search based; no language model or external AI credential is required.
- Public contact submissions saved in D1, with input limits, same-origin protection, a honeypot, and rate limiting. A coordinator reads them in Settings > Account access > Community inbox. No automatic response email is sent.
- Parent/guardian booking, role-scoped status and foreground tracking, driver review/availability/acceptance, reviewed service hours, Excel exports, and transactional audit records from the base app.
- A receiving-organization role linked by a coordinator to an approved active public meeting point. Staff see only rides ending there and release Key 2 after confirming the student is with them.
- A weekly impact text draft in the coordinator inbox section, generated from the last seven days of completed rides and approved service credits. It contains aggregate counts and requires human review. It never sends donor messages automatically.
- An isolated fictional practice workspace for every signed-in account. A native role selector switches among family, driver, organization, and coordinator views. These switches never change live pilot permissions.

## Try the idea

1. Open the published website and select Try the practice app.
2. Sign in and open the practice workspace. Each account starts with fictional records.
3. Select Organization view. Find the in-progress Emma Wilson ride to Community Activity Center. Confirm the fictional student is with you and release Key 2.
4. Select Driver view. Open that ride, enter Key 2, and complete it. Driver GPS requirements are relaxed only in practice mode.
5. Explore Family view and Admin view. New ride requests, manual assignments, approval checklists, service-credit reviews, and exports use the same API boundary as the live pilot.
6. The public Contact form saves to the live coordinator inbox, not to fictional practice data.

Practice route diagrams show location markers and, when the external directions service is available, road routes. Basemap tiles are intentionally not requested in practice. The old public tile endpoint was returning blocked imagery. Live map and directions setup remains explicit.

## Double-Lock rules

Key 1 is generated server-side at driver arrival and shown only to the assigned guardian. It expires after 15 minutes, locks after five incorrect attempts, and is consumed at pickup verification.

Key 2 is generated server-side only after authenticated staff for the ride's destination confirm the student is with them. Only that organization receives it. It expires after 15 minutes and locks after five incorrect attempts. Staff may reissue an expired or locked key. The assigned driver must enter Key 2 and have current GPS at the destination to complete a live ride. Key 2 is then consumed. Even an audited coordinator GPS-recovery close requires Key 2 and the organization confirmation. Operational exports redact both keys.

Live bookings require an active destination with a registered receiving-organization account. Approve the meeting point and staff access before offering it to families. A single organization account is scoped to a single meeting point; grant separate location accounts as needed.

## Before real student rides

- Confirm the initial owner email matches the hosting sign-in identity. Add a backup coordinator and review the actual driver/family/organization registers and consent through the organization's process.
- Add reachable coordinator contacts, approved meeting points, and organization staff accounts. Review every driver manually; no automation approves them.
- Configure the existing Mapbox and Twilio environment values if using live maps and SMS. SMS reminders need a configured scheduler, approved sender, consent, and tested delivery. In-app status works without SMS; do not advertise text delivery before setup.
- Finish the adult-device rehearsal, background-location limitations, monitoring, recovery, and retention decisions in TRIAL_RUNBOOK.md. Browser GPS is foreground only and can stop on a locked phone.
- Establish inquiry/participant retention and deletion procedures before collecting real student information. Contact messages are retained until the operator removes them.
- Read the actual requirement attachments when supplied and confirm any launch decisions that were not included in the chat.

## Donations

The user confirmed there is no Zeffy link or confirmed launch partner list yet. The Donate page therefore explains that online giving is not connected. It has no card-entry form and does not claim tax deductibility or automatic receipts.

When a verified checkout exists, set KY_DONATION_URL in the hosting environment and redeploy. Only HTTPS links to zeffy.com, www.zeffy.com, buy.stripe.com, or donate.stripe.com are accepted. Verify nonprofit details and receipt settings in that provider before accepting gifts. Domain attachment and nonprofit onboarding remain owner tasks.

## Deferred beyond the MVP

Generative AI, automatic SMS reminders without a provider/scheduler, donor email delivery, ride grouping, demand prediction, push notifications, background GPS guarantees, app-store builds, document-upload vetting, and an authenticated organization spanning multiple meeting points are not included. Matching and approvals remain coordinator led.

## Deployment and maintenance

The tracked .openai/hosting.json binds the Sites project and D1 database. The bundled Sites Vite plugin copies the manifest and ordered Drizzle migrations into the build output. Do not edit applied migrations. Use npm ci, npm run db:local, and npm run dev for local work. Production identity comes from Sites-owned oai-authenticated-user-* headers; the dev-only middleware strips client copies and supplies a fictional local identity after local sign-in. Never expose the bare local Worker as an Internet identity gateway.

The React/RSC, Vinext, Vite, and Cloudflare build dependencies were updated and compatible transitive patches applied. Excel export uses the browser build so ZIP filesystem/S3 readers are excluded from the hosted Worker. Run the existing unit and isolated Worker API suites after changes. Record validation evidence in VERIFICATION.md.
