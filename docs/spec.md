# Ghar Saathi product specification

**Status:** implementation in progress, updated 31 December 2026. The current product work is Milestone 1 offline maid billing; the voice, Today, backup, and shared statement features remain future milestone work.

## Product goal

Ghar Saathi helps one household keep a clear, shared record of regular home services. The owner records attendance, quantities, rates, and advances on one phone. The app shows how each monthly amount was calculated. A helper can review a statement and confirm it or flag an entry for the owner to resolve.

The core promise is **one record both sides can check**.

## Users and operating context

- **Owner:** one person in one household, using one phone in v1. The owner configures helpers and rates, marks daily records, reviews bills, shares statements, and resolves disputes.
- **Helper:** opens a link in a browser with no install and no login. A helper can view only the statement for the link they received, confirm it, or dispute listed days/advances with a note.
- The local app works offline after its first successful load. Local records and billing do not require an account or network connection. Statement sharing and dispute submission require a network connection.
- There is no multi-device sync in v1. Supabase Postgres stores only data needed for shared statements and their dispute workflow. Public access goes through RLS-protected tables and Supabase Edge Functions; there is no separate Node/Express server.

## V1 scope

### Included

- Phone-first React, Vite, and Tailwind app with IndexedDB storage, English and simple Hindi, DD/MM/YYYY display, INR, light and dark themes, and large touch targets.
- Helper profiles use one of two reusable billing types, with the maid attendance flow first:
  - **Attendance:** maid and other attendance-based helpers such as a cook.
  - **Quantity:** milk, newspaper, and other quantity-based services.
- Daily records: present, absent, half day, or a quantity (including an explicit zero/no-delivery record), with an optional owner note and an append-only change history.
- Required helper start date and optional inclusive end date. Attendance salary is prorated to active calendar days; expected entries exist only inside the active range.
- Effective-dated rates, monthly bills, paid-leave allowance, advances, carry-forward credit, and a “Why this amount?” breakdown.
- A Today screen for expected but unmarked records, one-tap “mark as usual,” open disputes, and completed monthly bills ready for the owner to settle outside the app.
- A per-helper, per-month shareable statement with a 30-day, revocable link. The helper can confirm individual days and advances or dispute them with a note. Republishing changed rows resets their confirmations.
- A Hindi/English shared-statement language toggle with matching text and browser SpeechSynthesis playback (Milestone 3); when the requested voice is missing, keep the selected language's text visible and show a short notice.
- Manual, passphrase-protected JSON export/import backup for the local ledger and link-management state.

The first setup path is a maid profile. Add the milk/quantity flow in Milestone 1 only after the maid flow is complete and if the remaining time permits. The same attendance and quantity types should support a cook or newspaper profile without introducing a new billing algorithm.

### Milestone sequencing

- By 8 January 2027, Milestone 1 delivers offline maid setup, attendance, billing, and its “Why this amount?” breakdown. Milk/quantity is conditional on completing this path first.
- From 9–17 January, Milestone 2 delivers shared statements and disputes.
- From 18–23 January, Milestone 3 delivers bilingual statement text and speech, Today, backup, and the planned test/acceptance work.
- From 24–26 January, the release work completes the README, Evidence Pack, and challenge submission. The submission deadline is 26 January 2027.

### Out of scope

- Dues, bill reminders, and warranties.
- Payments or payment processing, chatbot, GPS, face recognition, helper accounts, phone-number collection, or multi-device sync.
- Automatic cloud backup of the owner's ledger.

## Main user flows

1. **Set up a helper:** choose attendance or quantity type, name, start date, optional end date, expected service days, and initial rate. Quantity profiles also have a unit such as litres or copies.
2. **Record today:** mark an expected attendance day as present, absent, or half day; or enter a quantity/explicit no-delivery record. Add an optional note. The owner can use “Mark as usual” to fill all eligible unmarked entries for today in one tap. The app records every later correction in history.
3. **Review a bill:** select a calendar month, resolve missing expected entries, inspect the calculation and rate periods, and review advance credit. The bill remains a draft while expected entries are missing.
4. **Share a statement:** generate a snapshot for one helper and one month. Before showing/copying the link, the app clearly warns that anyone holding it can view and dispute that statement until it expires or is revoked. The helper sees the first name, relevant dates, entries, rates, advances, total, and calculation breakdown; no phone number or private owner notes are included.
5. **Resolve a dispute:** the helper identifies a day or advance and submits a note. The owner sees the open dispute, reviews the local record, and accepts or rejects it with an owner note. Accepting a dispute requires an owner edit to the local ledger; the edit is audited and the owner publishes an updated statement snapshot or revokes the link.
6. **Read the statement in Hindi:** show a Hindi text version. If a Hindi browser voice is available, the play control speaks it with browser speech synthesis. If speech is unsupported or unavailable, the Hindi text remains readable and the UI explains that audio is unavailable.
7. **Back up or restore:** export a passphrase-protected JSON backup for the owner to keep locally. Import decrypts and validates a backup, previews what it will replace, and restores it only after explicit confirmation.

## Domain and billing rules

### Dates and expected records

- Each helper has a required start date and optional end date. Both dates are inclusive; end date must be on or after start date. A helper is active only within that range.
- The owner configures expected service weekdays per helper. Today treats an expected date with no record as unmarked only when it falls inside the helper's active range. An explicit zero/no-delivery quantity is different from a missing record.
- A monthly bill cannot be finalized while any expected active date in that month is unmarked. The owner can correct the schedule if a day was not actually a service day; that correction is recorded. Dates outside the active range are not missing entries.
- Store service dates as local calendar dates (`YYYY-MM-DD`) rather than converting them through UTC. Display them as DD/MM/YYYY. Calculation uses the calendar month containing each service date, including leap-year February.
- The owner may correct past entries. Corrections must preserve the old and new value, timestamp, and optional reason in local history.
- If the helper is inactive for the whole month, do not create a bill or mark that month as having missing entries.

### Attendance salary

- An attendance helper has a monthly salary rate with an effective-from date. A rate is effective on its selected date and remains active until the next rate change.
- For each date in the intersection of the calendar month and the helper's active range, add that date's effective monthly salary divided by the number of calendar days in that month. Dates before the start date or after the end date do not contribute. This gives a full-month base when active for the whole month and prorates joining/leaving months by active calendar days.
- For each unpaid absence, deduct the effective monthly salary for that date divided by the calendar days in that month. A half day has a 0.5-day deduction unless the remaining half day is covered by paid leave. Present days have no deduction.
- Paid leave is configured per helper, defaults to 2 days per calendar month, and does not roll over. Automatically allocate it to absence portions in date order: a full absence uses 1 day and a half-day absence uses 0.5, up to the remaining allowance. Any uncovered portion is unpaid and deducted using that date's effective monthly salary divided by that month's calendar days.
- The owner can override the automatically allocated paid-leave amount for an absence. Explicit overrides must be in 0.5-day increments, cannot exceed that absence, and together cannot exceed the monthly allowance. After an override, recalculate non-overridden absences in date order from the remaining allowance. Show the resulting paid/unpaid portions before saving.
- The bill explains the base salary by effective rate period, each paid-leave allocation, and each unpaid-day deduction.

### Quantity vendors

- Each quantity record contains a non-negative decimal quantity, a unit, and an optional note. A zero quantity is a real, explicit no-delivery record.
- Each rate has an effective-from date and a price per unit. A daily charge is quantity multiplied by the rate effective on that date.
- A rate change applies from its selected date, inclusive. Past rate changes and daily record corrections remain visible in history.
- Quantity charges are based on explicit quantities recorded on active dates; there is no monthly salary proration for a quantity helper.

### Mark as usual

- “Mark as usual” applies to today's expected entries that are inside each helper's active range and have no record yet. It never overwrites an existing record.
- For attendance helpers it records Present. For quantity helpers it copies the most recent explicit quantity for that helper on the same weekday; if none exists, it uses the most recent explicit quantity on any prior weekday. An explicit zero is a valid usual quantity. If there is no prior quantity, leave that helper unmarked and show why.
- Apply all eligible records with one tap, show which entries were created or skipped, and offer an immediate undo. Record the origin as “mark as usual” in the edit history.

### Advances, carry-forward, and rounding

- An advance is a dated monetary ledger entry. Voiding or correcting it requires an owner reason and an audit record.
- Apply the month's advances and any previous excess-advance credit against the month's calculated service amount. If the result is below zero, the helper owes ₹0 for that month and the remaining credit carries forward. Do not turn a carried credit into a negative payable amount.
- Use base-10 decimal arithmetic; do not round daily deductions, rate-period amounts, line items, or the carried credit to whole rupees. Round only the final amount payable to the nearest rupee using half-up rounding. Show the unrounded inputs and the rounded payable clearly in the breakdown.
- `Why this amount?` must show the active date range and active calendar-day count, rate periods, base amount, present/absent/half-day counts, paid leave used, unpaid deductions, quantity totals and rates where relevant, advances, opening credit, final payable, and closing credit.

## Screens and content

- **Today:** overdue and current expected entries that are unmarked, open disputes, and bills ready to settle. A bill is “ready to settle” only after its calendar month has ended, it has no missing expected entries, and it has no open disputes. It is then available for review/off-app settlement; it does not represent a payment or payment status.
- **Helper ledger:** profile/rate history, expected service days, daily records, advance history, monthly bill history, and corrections.
- **Bill detail:** a readable calculation breakdown with no hidden rounding at intermediate steps.
- **Shared statement:** only the selected helper's first name and one month's relevant rows, amounts, rates, advance rows, total, and confirmation/dispute controls. For attendance bills, show the active range and calendar-day proration basis. Never include a phone number, another helper's data, or private owner notes.
- Use English and simple Hindi for the app and shared statement, with an owner-selectable language. Touch targets should be at least 44 CSS pixels high and controls should remain usable at a 320 CSS-pixel viewport width. Light and dark themes must both meet readable contrast.

## Local JSON backup and restore

- Manual JSON backup/restore is part of v1; it is local-only and does not upload to Supabase or any hosting provider.
- Export creates a versioned JSON file protected with an owner-entered passphrase. Its encrypted payload contains the local ledger, schedules, rates, advances/carry credit, audit history, and owner management tokens needed to manage existing share links. It contains no Supabase project keys or service credentials.
- Before export, warn that the file contains sensitive household and financial data and must not be shared or committed. Keep backup files out of Git.
- Import requires the passphrase, validates the envelope and payload schema, and previews the data to be replaced. It restores by replacing the current local dataset only after explicit owner confirmation; it must not silently merge or partially apply data.
- A failed decrypt, invalid schema, or interrupted import leaves current data unchanged. There is no passphrase recovery; losing the passphrase makes that backup unusable.

## Share and data security model

- A share URL is a bearer credential. Use a cryptographically random helper token with at least 256 bits of entropy, show it only when creating/copying the link, store only its hash in Supabase, and enforce expiration and revocation on every request. A link is scoped to exactly one helper and one statement month and expires 30 days after creation.
- Put the helper token in the URL fragment (`#t=<token>`), not the path or query. On page load, read it once, immediately remove it from the visible URL with `history.replaceState`, and send it only in the HTTPS request body to the Edge Function. Fragments are not sent in the initial HTTP request or referrer. Do not use third-party scripts, analytics, or logs that can capture the fragment.
- Because there is no login, use a **separate owner management token** for resolve/revoke operations. The owner token is stored only in the owner's IndexedDB and has a different hash from the helper token. The helper token can read, confirm, and submit a dispute; it cannot resolve, edit, or revoke. Anyone who receives/forwards a helper link can act as that helper until the link expires or is revoked; this is an explicit bearer-link limitation.
- Public browser requests must go through Supabase Edge Functions. The anon role gets no direct select/insert/update access to statement, token, or dispute tables. Edge Functions validate the relevant token, status, expiry, allowed operation, and statement ownership before querying or mutating a row. Responses must use an allowlisted statement DTO and return only the one statement named by the validated token.
- Use database constraints to keep a dispute's statement and target row within the statement authorized by the token. Replaying a submission must not create duplicate disputes or duplicate owner actions.
- Keep a confirmation state for every displayed attendance/quantity row and every advance row. Bind each response to the content of that row, not only to the statement's global revision. On republish, compare row content: reset confirmation for changed rows and the overall statement confirmation; keep unchanged row confirmations. Preserve prior responses in the statement history.
- Do not put a service-role key in the browser bundle, any `VITE_*` variable, IndexedDB, source control, or logs. Store server secrets only in the Supabase project secret store. Environment files must be ignored by Git.
- Do not log bearer tokens, names, daily records, notes, or financial amounts. Do not add analytics or third-party speech services. Set a restrictive referrer policy on statement pages and avoid sending the link token to unrelated origins.
- Expiration/revocation must deny both reading and writing immediately from the next server request. Delete the remote statement, token metadata, and dispute records 30 days after whichever happens first: the link's expiry or revocation. The owner app should sync dispute records locally while the link is active so the cleanup window does not erase the only copy.

## Testable acceptance criteria

### Local records and offline behavior

- **A1:** After the first successful load, the app shell and locally stored helper records are available offline. Creating/editing records and calculating a bill work without a network connection.
- **A2:** Creating an attendance helper requires its expected weekdays and initial monthly rate. Creating a quantity helper requires expected weekdays, a unit, and an initial per-unit rate.
- **A3:** Every helper requires a start date and may have an end date. End date cannot precede start date. Both are inclusive, and expected records are generated only on configured service weekdays within the active range.
- **A4:** For an expected active date, attendance can be set to present, absent, or half day with an optional note. Quantity can be a non-negative decimal, including zero, with an optional note. A missing record remains distinguishable from an explicit zero.
- **A5:** Editing a record, rate, schedule, start/end date, or advance creates a timestamped local history item containing the prior and new values. Voiding an advance requires an owner reason.
- **A6:** Today lists every expected active date through today that has no record, every open dispute known locally, and each bill that is ready to settle. A bill is ready only if its month has ended, all expected active entries are marked, and it has no open disputes. It does not label a missing entry as absent or zero.

### Billing

- **A7:** For an attendance helper active for only part of a month, the base equals the sum of the effective monthly salary divided by that month's calendar days for each active calendar date. For example, joining on the 16th of a 30-day month contributes 15 active days. Leaving date is included. A wholly inactive month has no bill. The bill breakdown and shared statement show the active date range and active-day proration basis.
- **A8:** A stable monthly salary produces the configured monthly base across active dates before deductions. An unpaid full absence deducts `monthly salary / calendar days`; an unpaid half day deducts half of that daily amount. A paid absence causes no deduction for the covered portion. For a ₹6,000 January salary, 3 full absences, 2 days of paid leave, and ₹500 of advances, the final bill is ₹5,306 (₹6,000 − ₹6,000/31 − ₹500, rounded only at the final payable).
- **A9:** Paid leave defaults to 2 days per calendar month, can be configured, resets at the next calendar month with no rollover, and cannot exceed its configured amount. The app allocates full absences as 1 day and half-day absences as 0.5 in chronological order. The owner can override an allocation; automatic entries are recalculated in date order from the remaining allowance. Any uncovered portion is deducted.
- **A10:** A mid-month salary change applies the salary effective on each active date divided by that month's calendar days. A mid-month quantity-rate change uses the old rate before the effective date and the new rate on/after it.
- **A11:** A quantity bill equals the sum of each explicit active-date quantity times the rate effective on that day. A zero entry contributes zero; an unmarked expected active day blocks finalization.
- **A12:** Advances and opening credit are applied before the final payable is rounded. If they exceed the service amount, final payable is ₹0 and the excess is carried to the next bill. Repeated monthly calculations do not silently discard that credit.
- **A13:** Intermediate amounts are not rounded to whole rupees. The final payable uses nearest-rupee half-up rounding, including exact half-rupee cases. `Why this amount?` exposes every input to the calculation.
- **A14:** A month with any unmarked expected active dates cannot be finalized as complete; the UI lists the missing dates. A bill becomes ready to settle only after the month ends, all expected active dates are marked, and no statement dispute is open. A completed month can be reopened by the owner, with an audit entry.
- **A15:** “Mark as usual” fills all eligible unmarked entries for today in one tap. It records Present for attendance and the most recent same-weekday explicit quantity for quantity helpers (falling back to the most recent explicit quantity). It never overwrites; if no quantity history exists, it skips that helper. The owner can undo the generated records.

### Statement and disputes

- **A16:** Before showing/copying a generated link, the owner sees a clear bearer-link warning and must acknowledge it. The link reveals only its one helper/month statement: first name, dates, attendance or quantities, effective rates, advances, totals, and breakdown. It does not reveal phone numbers, internal notes, another helper, or the household's other months.
- **A17:** A helper can confirm each displayed day/quantity row and each advance separately, or dispute a displayed day/advance with a note. A helper token cannot resolve a dispute, edit local records, or revoke a link.
- **A18:** The owner can accept or reject a dispute with a resolution note using the separate owner token. Accepting a dispute requires an audited local ledger edit and a deliberate republish/update or revoke action.
- **A19:** Republishing an unchanged statement preserves confirmations. Republishing changed data resets confirmation only for changed rows plus any statement-level total confirmation; unchanged row confirmations remain. Prior responses remain in history, and helpers can confirm the changed rows again.
- **A20:** A helper token is rejected after 30 days or revocation. Remote statement, token metadata, and dispute records are deleted 30 days after whichever happens first: expiry or revocation. A token for statement A cannot read or mutate statement B. Token guessing, malformed input, duplicate submission, and unauthorized operation tests return no statement data and do not mutate another statement.
- **A21:** The helper token is in the URL fragment, is removed from the address bar immediately after the app reads it, and is sent only in an HTTPS request body. It is absent from the initial document request, referrer, query string, logs, and analytics.
- **A22:** If a helper submits while offline or the server is unavailable, the UI does not display success; it keeps the note available for an explicit retry and avoids duplicate submission on retry.

### Usability, language, and privacy

- **A23:** All user-facing primary flows are available in English and simple Hindi. Dates display DD/MM/YYYY and money displays as INR.
- **A24:** In Milestone 3, a language toggle switches shared-statement text and speech language together between Hindi and English. The play control uses browser SpeechSynthesis only. If the selected language voice is missing or speech is unsupported, the selected language text remains visible and a short notice explains audio is unavailable.
- **A25:** Both themes are readable, primary controls meet the 44 CSS-pixel touch target, and the main flows work at 320 CSS-pixel width.
- **A26:** No payments, chat, GPS, face recognition, helper login, or phone-number collection are present. Supabase service credentials and real household data are absent from the Git repository.
- **A27:** The owner can export a passphrase-protected, versioned JSON backup and restore it after passphrase and schema validation. Import previews the replacement and requires confirmation; a failed or interrupted import leaves the current data intact. The backup includes local owner link-management state but no Supabase keys, and is never uploaded automatically.

## Edge cases to cover

- 28-, 29-, 30-, and 31-day months; year boundaries; and a rate change on the first or last day of a month.
- Joining and leaving on the first/last day, joining and leaving mid-month, an end date equal to the start date, and a helper inactive for a whole month.
- Duplicate effective dates, retroactive rate edits, schedule corrections, and editing an entry after a bill or statement has been produced.
- Paid-leave allowance exhausted, automatic chronological allocation across full/half days, an override that moves leave to a later date, fractional remaining allowance, and a month with no absences.
- Multiple advances, excess advance credit, later advances that consume existing credit, a voided advance, and a dispute against an advance.
- Decimal quantities, zero/no delivery, missing quantity, a rate change between deliveries, and invalid negative or non-finite input.
- Exact half-rupee rounding and carry-forward amounts with fractional rupees.
- Expired or revoked links, a helper link forwarded to someone else, invalid or cross-statement row identifiers, replayed disputes, service outage during submit, and owner-token loss.
- Confirming advances independently, republishing with one changed day, one changed advance, changed rate effects, and an unchanged statement; only affected confirmations reset.
- Fragment token removal before requests, no token in initial HTTP/referrer/query/log data, and successful token validation from the HTTPS request body.
- “Mark as usual” with existing records, no prior quantity, same-weekday quantity, fallback quantity, explicit zero, and undo.
- Browser speech unsupported, no Hindi voice installed, speech interrupted, and Hindi text fallback.
- Browser storage cleared, unavailable, or full. The UI must not claim a local write was saved when IndexedDB reports an error.
- Wrong backup passphrase, tampered or unsupported backup version, storage failure during restore, and a backup containing active owner link-management tokens.

## Test plan and milestone gates

- **Milestone 1 first (by 8 January):** add test-first coverage for maid billing: inclusive start/end dates and no active dates; expected-entry completeness; 28/29/30/31-day month proration; automatic paid leave by date, exhausted/fractional allowance and explicit overrides; mid-month salary changes; advances, opening and closing credit; no intermediate rounding and final half-up rounding. Include the ₹6,000 January example in A8. Then implement the calculations in a pure TypeScript module and run its focused tests.
- **Milestone 1 persistence/UI:** test IndexedDB schema upgrades, transaction success/failure, records surviving reload/offline use, profile and audit history, the add-maid/attendance/advance/month-bill path, and the displayed “Why this amount?” matching the same calculation result. Add milk/quantity tests and UI only if maid flow is complete and time remains.
- **Milestone 2 (9–17 January):** test statement DTO privacy, helper/owner token permissions, URL-fragment handling, RLS/Edge Function cross-statement isolation, expiry/revocation/retention, independent day and advance confirmations, changed-row reset behavior, dispute retries, and service outage handling.
- **Milestone 3 (18–23 January):** test English/Hindi text and speech language coupling, missing/unsupported browser voice notice, Today readiness, mark-as-usual and undo, protected backup encrypt/decrypt, wrong passphrase, tampering/unsupported versions, preview, and atomic restore failure. Run phone-width/accessibility, offline, and full acceptance passes.
- **Release (24–26 January):** run the documented test, lint, and production build commands; verify CI status and release evidence; prepare README and Evidence Pack; record only checks and submissions that actually happened.

## Remaining risks and implementation checks

1. **Attendance schedule:** the owner configures expected weekdays. The implementation needs a quick way to mark one-off holidays/non-service dates; it must not infer an absence from a blank day.
2. **Paid-leave remainder:** automatic allocation can partially cover a full absence if only 0.5 leave day remains; the other 0.5 is deducted. The owner has accepted this treatment.
3. **Owner token loss:** an encrypted backup now preserves owner link-management tokens. If both local data and backup are lost, an owner cannot revoke or resolve remotely; the link will expire within 30 days and server data is deleted 30 days after expiry/revocation.
4. **Remote cleanup window:** data deletion is fixed at 30 days after expiry or revocation, even if a dispute is still open. The owner app must sync disputes locally and surface a cleanup deadline so the owner can resolve them in time.
5. **Backup passphrase:** JSON backup is passphrase-protected and cannot be recovered by the app. The export/import UX must make the passphrase requirement clear and avoid storing it.
6. **Forwarded link:** accepted for v1. Anyone with a link can act as that helper until expiry/revocation; first-name-only display, a clear pre-share warning, revocation, and 30-day expiry reduce exposure but do not prove the viewer is the intended helper.
7. **Hindi and English speech:** browser voices vary by operating system and may be missing. The selected-language text fallback and notice are required; audio availability cannot be guaranteed on every phone.
