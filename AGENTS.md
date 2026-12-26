# Ghar Saathi agent instructions

## Current task boundary

The current task is planning-only. Do not create application source code until the owner asks to begin implementation. The product baseline is in `docs/spec.md`; milestone dates are in `docs/milestones.md`.

## Coding rules for future implementation

- Use React, Vite, Tailwind, IndexedDB, and Vercel as the product stack. Prefer strict TypeScript for billing and data boundaries unless the owner selects JavaScript before scaffolding.
- Keep billing calculations in a pure domain module separate from UI components and persistence. Use base-10 decimal arithmetic, explicit date-only values, and no browser floating-point shortcuts for money. Keep rounding at the final payable only.
- Keep IndexedDB access behind a repository layer with versioned schema upgrades. Local ledger features must work offline after first load; cache only static app assets in the service worker.
- Keep English and Hindi copy in translation dictionaries. Use semantic controls, keyboard support, readable contrast, and 44 CSS-pixel minimum touch targets.
- Build the first useful path around attendance and quantity helper types. Do not add dues, warranties, payments, chatbot, GPS, face recognition, or multi-device sync without a revised spec.
- Keep the calculation breakdown derived from the same calculation result used for the bill. Do not duplicate formulas in components or statement rendering.
- Record corrections and rate changes as history; do not silently overwrite the only record of an earlier value.
- Include passphrase-protected, versioned JSON export/import in v1. Import must validate and preview before replacing local data; never silently merge or partially restore.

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
- In every function, verify token hash, operation, expiry/revocation, statement ID, and any day/advance target before reading or writing. Scope all statements and child rows to the statement ID resolved from the token. Add database constraints that prevent a dispute from targeting a row from a different statement. Make retries idempotent.
- Keep service-role credentials only in Supabase server-side secrets. Never expose service-role credentials to the client or place any secret in a `VITE_*` variable. Browser-visible project configuration is still not to be committed under this project's “never commit keys” rule.
- Do not log tokens, names, notes, quantities, or financial values. Do not add analytics or third-party speech services. Use a restrictive referrer policy and avoid loading statement URLs from unrelated origins.
- Expiry and revocation must be checked server-side on every read and write. Delete remote statement, token metadata, and dispute records 30 days after whichever happens first: expiry or revocation. Sync disputes locally while the link is active and surface the cleanup deadline.
- Before showing or copying a helper link, present a clear warning that anyone holding the link can view and dispute that statement until expiry/revocation; require owner acknowledgement.
- Treat a share URL as a bearer credential: anyone holding it can act within that link's helper permissions until expiry or revocation.

## Privacy and sample data

- Use made-up names and values in fixtures, screenshots, demos, examples, and documentation. Never use real helper or household data in tests, logs, commits, or challenge evidence.
- Never commit keys, `.env` files, Supabase service credentials, Vercel credentials, or owner/helper tokens. Keep `.env*` ignored, except a placeholder-only `.env.example` if the owner later requests one.
- Treat backup JSON files as sensitive. Protect backup payloads with a passphrase; do not upload them, log them, include them in screenshots, or commit them. The backup can contain owner link-management tokens, so `.gitignore` must exclude the app's backup filename pattern.
- Never store the backup passphrase. Explain that a lost passphrase makes the backup unrecoverable.
- Do not store helper phone numbers. Do not include internal owner notes in shared statements.
- Do not claim data is saved until the IndexedDB transaction commits. Show a clear failure state if local persistence fails.

## Testing and verification

- On Windows, run project commands with `npm.cmd`; do not substitute `npm` or shell-specific aliases.
- Do not add or run tests, builds, or dependency installation during a planning-only task. For implementation tasks, first inspect the actual `package.json` scripts and use the project's existing commands; do not invent script names.
- When implementation is authorized, add tests for billing calculations and edge cases, IndexedDB schema/persistence and offline use, JSON backup encrypt/decrypt, wrong passphrase, tampered/unsupported data, atomic restore failure, statement DTO privacy, helper/owner token permissions, RLS/Edge Function cross-statement isolation, expiry/revocation/retention cleanup, dispute retries, and the Hindi speech fallback.
- Before reporting implementation as complete, run the relevant tests and production build using `npm.cmd`, and report the exact commands/results. Do not claim a test passed if it was not run.
- For any Supabase security change, verify that an unauthenticated direct table request is denied and that a token for one statement cannot access or mutate another statement.

## Git and evidence

- Keep commits focused. Use a short conventional subject such as `docs: define helper ledger scope` or `feat: add monthly attendance billing`.
- Before committing, inspect the staged file list and confirm it contains no `.env`, token, key, generated local database, or real household data.
- Confirm no JSON backup file is staged; an encrypted backup remains sensitive and must not be committed.
- Never commit keys, even if a key is described as public. Keep local secrets outside version control.
- Update `evidence.md` after every project task. Record the stage, actual date, actual model label, actual effort, actual token count when shown, Codex capability used, and why it was useful. If a value is not visible, write `not available`; do not estimate or infer it.
- Do not claim an implementation, test, review, deployment, or submission stage that has not happened.
