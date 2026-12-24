# MVP verification - December 23, 2026

The final compiled local Worker passed 494 integration assertions against a fresh, isolated D1 database. The PASS-line count and suite summary both equal 494. All 29 unit tests and the TypeScript check passed, and the production build succeeded.

## Automated checks

- All four ordered D1 migrations applied to a fresh isolated database, including the public-inquiry table.
- Existing identity binding, revocation, role scope, register eligibility, consent, version guards, idempotency, concurrency, audit/history rollback, request logging, and service-hour calculations remain covered.
- Both Double-Lock steps are server controlled. Added checks cover organization-only Key 2 release, destination-scoped records, private contact/notes redaction, hidden keys for driver/parent/coordinator, a missing Key 2, five-attempt lockout, idempotent incorrect-entry retries, expiration, staff reissue, and successful driver completion. Coordinator GPS recovery still consumes an organization-issued Key 2.
- Anonymous public pages render successfully and expose Donate navigation. The unconfigured Donate page explicitly says checkout is not connected.
- Public inquiries persist to D1. Anonymous/parent inbox reads, cross-origin submissions, and invalid contact details are rejected. Coordinator reads return the saved message.
- Excel workbooks were produced by the compiled Worker using the export-only browser build of ExcelJS and parsed by the test runner. Existing role-scoped sheets, history, typed values, and reconciled totals passed.
- Production dependency audit: zero known advisories. Four moderate development-only findings remain in the Drizzle generation toolchain; no forced major downgrade was applied.
- External route-provider availability was excluded from the deterministic integration suite. Provider contracts, missing-configuration behavior, and explicit practice simulation remain tested.

The test server listens only on 127.0.0.1. SQL fault injection and simulated gateway headers are confined to an isolated test database. Local tests do not establish the behavior of a production identity gateway.

## Browser checks

The public homepage was visually checked at 390 px and 1440 px. The FAQ helper returned the published Double-Lock answer. A fictional contact submission returned HTTP 201 in the local server log. Local sign-in loaded the practice records. The organization confirmed the in-progress fictional Emma Wilson ride and received a server-issued Key 2; the driver entered that key and the page showed a completed handoff.

Blocked public basemap tiles were removed from practice mode. The app now labels its tile-free practice route diagram. Live Mapbox configuration still fails closed when missing. A native practice-role selector replaces the less reliable popup selector. Temporary browser viewport overrides were reset.

## Production and launch boundaries

The hosting result and literal public URL are recorded in the conversation. Live data remains invitation-only even though the website is public. Verify negative unauthenticated/header-spoof requests against the published gateway during handoff; simulated local identities alone are insufficient.

No real student GPS/device rehearsal, operational SMS delivery, unattended notification schedule, provider payment enrollment, backup restore, or donation checkout has been claimed as verified. Complete the trial runbook with adults before collecting student information or operating rides. The actual requirement PDFs/DOCX were absent at the supplied paths, so full document compliance remains unverified.
