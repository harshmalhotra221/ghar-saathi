# Ghar Saathi agent instructions

## Current task boundary

Implementation is underway in Milestone 1. The current authorized work is the offline maid billing path and its tests, followed by the remaining Milestone 1 work described in `docs/milestones.md`. Do not start quantity billing until the maid flow is complete; quantity may be included in Milestone 1 only if schedule allows. The product baseline is in `docs/spec.md`; dates and delivery workflow are in `docs/milestones.md`.

## Coding rules for future implementation

- Use React, TypeScript, Vite, Tailwind, IndexedDB, and GitHub Pages for the static app. Supabase Postgres, RLS, and Edge Functions are only for shared statements and disputes. Do not add a separate Node or Express backend.
- Keep billing calculations in a pure domain module separate from UI components and persistence. Use base-10 decimal arithmetic, explicit date-only values, and no browser floating-point shortcuts for money. Keep rounding at the final payable only.
- Keep IndexedDB access behind a repository layer with versioned schema upgrades. Local ledger features must work offline after first load; cache only static app assets in the service worker.
- Keep English and Hindi copy in translation dictionaries. Use semantic controls, keyboard support, readable contrast, and 44 CSS-pixel minimum touch targets.
- Build the first useful path around the maid attendance flow. Add milk/quantity only after the maid flow is complete and only if Milestone 1 schedule allows. Do not add dues, warranties, payments, chatbot, GPS, face recognition, or multi-device sync without a revised spec.
- Keep the calculation breakdown derived from the same calculation result used for the bill. Do not duplicate formulas in components or statement rendering.
- Record corrections and rate changes as history; do not silently overwrite the only record of an earlier value.
- Include passphrase-protected, versioned JSON export/import in v1. Import must validate and preview before replacing local data; never silently merge or partially restore.
- Each helper has an inclusive start date and optional inclusive end date. Attendance base salary includes only active calendar dates, each prorated as effective monthly salary divided by that month's calendar days. Expected attendance/quantity entries exist only on scheduled dates inside the active range; an entirely inactive month has no bill.
- Allocate paid leave automatically by date across absences: full day 1, half day 0.5, with no rollover. Owner overrides are explicit paid-leave amounts in 0.5-day increments; validate total usage against the allowance and recalculate non-overridden absences in date order.
- “Mark as usual” fills only today's unmarked, expected, active entries. Attendance becomes Present; quantity copies the latest explicit value for the same weekday, falling back to the latest prior value. Do not overwrite. Make all eligible entries in one tap, show skips, preserve an undo, and record the action in history.

## Billing and data rules

- Expected service weekdays are explicit per helper. A missing expected entry is not an absence and a missing quantity is not a zero quantity. Do not finalize a month while expected entries are missing.
- Effective dates are inclusive and use local calendar dates. Use the salary/rate effective on each service date.
- Implement the unpaid-day and half-day deductions, paid-leave behavior, calendar-day proration, advances, carry-forward credit, and final half-up rupee rounding exactly as specified in `docs/spec.md`.
- Validate non-negative finite quantities, rates, and advances. Use stable IDs and preserve audit history for edits, voids, statement republishes, and dispute resolutions.
- When an owner accepts a dispute, update the local ledger through the normal audited edit path and require a deliberate statement update or revocation.

## Supabase and security rules

- Supabase is only for the share-statement workflow and dispute records. Never sync the complete local household ledger.
- All public share requests go through Edge Functions. Enable RLS and deny direct anonymous table access. Do not rely on the client to scope a statement query.
- Generate independent cryptographically random helper and owner tokens with at least 256 bits of entropy. Persist only token hashes in Supabase; keep the owner token only in the owner's IndexedDB. The helper token permits statement read, confirmation, and dispute submission only. The owner token permits owner-only dispute resolution and link revocation only.
- Put the helper token in the URL fragment (`#t=...`), never the path or query. Read it once on load, remove it from the visible URL immediately with `history.replaceState`, and send it only in an HTTPS request body. Use a restrictive referrer policy; do not include third-party scripts, analytics, or logging that can capture the fragment.
- In every function, verify token hash, operation, expiry/revocation, statement ID, and any day/advance target before reading or writing. Scope all statements and child rows to the statement ID resolved from the token. Add database constraints that prevent a dispute from targeting a row from a different statement. Make retries idempotent.
- Give every displayed day/quantity row and advance its own confirmation state. A republish compares content: reset only changed row confirmations and the overall confirmation, keep unchanged row confirmations, and preserve prior responses in history.
- Keep service-role credentials only in Supabase server-side secrets. Never expose service-role credentials to the client or place any secret in a `VITE_*` variable. Browser-visible project configuration is still not to be committed under this project's “never commit keys” rule.
- Do not log tokens, names, notes, quantities, or financial values. Do not add analytics or third-party speech services. Use a restrictive referrer policy and avoid loading statement URLs from unrelated origins.
- Expiry and revocation must be checked server-side on every read and write. Delete remote statement, token metadata, and dispute records 30 days after whichever happens first: expiry or revocation. Sync disputes locally while the link is active and surface the cleanup deadline.
- Before showing or copying a helper link, present a clear warning that anyone holding the link can view and dispute that statement until expiry/revocation; require owner acknowledgement.
- Treat a share URL as a bearer credential: anyone holding it can act within that link's helper permissions until expiry or revocation.

## Privacy and sample data

- Use made-up names and values in fixtures, screenshots, demos, examples, and documentation. Never use real helper or household data in tests, logs, commits, or challenge evidence.
- Never commit keys, `.env` files, Supabase service credentials, hosting credentials, or owner/helper tokens. Keep `.env*` ignored, except a placeholder-only `.env.example` if the owner later requests one.
- Treat backup JSON files as sensitive. Protect backup payloads with a passphrase; do not upload them, log them, include them in screenshots, or commit them. The backup can contain owner link-management tokens, so `.gitignore` must exclude the app's backup filename pattern.
- Never store the backup passphrase. Explain that a lost passphrase makes the backup unrecoverable.
- Do not store helper phone numbers. Do not include internal owner notes in shared statements.
- Do not claim data is saved until the IndexedDB transaction commits. Show a clear failure state if local persistence fails.

## Testing and verification

- On Windows, run project commands with `npm.cmd`; do not substitute `npm` or shell-specific aliases.
- Add GitHub Actions CI during Milestone 1 as soon as the real package scripts exist. Keep the workflow limited to commands declared in `package.json`; verify the same checks locally with `npm.cmd`.
- Do not add or run tests, builds, or dependency installation during a planning-only task. For implementation tasks, first inspect the actual `package.json` scripts and use the project's existing commands; do not invent script names.
- Milestone 1 tests cover billing calculations and edge cases first, including start/end date proration, automatic and overridden leave, rate changes, advances, carry-forward, and final rounding; then IndexedDB schema/persistence and offline use. Later milestone tests cover JSON backup encrypt/decrypt, wrong passphrase, tampered/unsupported data, atomic restore failure, statement DTO privacy, helper/owner token permissions, URL-fragment handling, RLS/Edge Function cross-statement isolation, expiry/revocation/retention cleanup, independent advance confirmations, republish reset behavior, mark-as-usual/undo, dispute retries, and the Hindi speech fallback.
- Before reporting implementation as complete, run the relevant tests and production build using `npm.cmd`, and report the exact commands/results. Do not claim a test passed if it was not run.
- For any Supabase security change, verify that an unauthenticated direct table request is denied and that a token for one statement cannot access or mutate another statement.

## Git and evidence

- Keep commits focused. Use a short conventional subject such as `docs: define helper ledger scope` or `feat: add monthly attendance billing`.
- Use one milestone branch and one pull request per milestone. Branch from the latest `main` with a descriptive name such as `milestone-1-offline-billing`; request `@codex review` on every PR, address findings, and merge before starting a branch for the next milestone. Do not push milestone work directly to `main`.
- Deploy the static app to GitHub Pages through GitHub Actions after its milestone PR is reviewed and merged to `main`. Keep GitHub Pages scoped to `/ghar-saathi/`; do not include deployment secrets in source control.
- Before committing, inspect the staged file list and confirm it contains no `.env`, token, key, generated local database, or real household data.
- Confirm no JSON backup file is staged; an encrypted backup remains sensitive and must not be committed.
- Never commit keys, even if a key is described as public. Keep local secrets outside version control.
- Update `evidence.md` after every project task. Record the stage, actual date, actual model label, actual effort, actual token count when shown, Codex capability used, and why it was useful. If a value is not visible, write `not available`; do not estimate or infer it.
- Do not claim an implementation, test, review, deployment, or submission stage that has not happened.
