# Ghar Saathi milestone plan

**Planning date:** 26 December 2026 (UTC date). Dates below are calendar dates for the challenge and assume India time for app behavior. **Submission deadline: 24 January 2027.**

The schedule puts offline billing first, the shared statement in week 2, and the final submission on the stated deadline. No app code is being created in this planning task.

## Dated milestones

| Dates | Milestone | Deliverables and exit check | Stages | Suggested model / effort |
| --- | --- | --- | --- | --- |
| 26 Dec 2026 | Lock product baseline | Apply helper active dates/proration, automatic date-ordered paid leave with owner override, row-level advance confirmations, “mark as usual,” fragment tokens, CI/PR workflow, and week-one cut order. No source code in this planning task. | Understand, Plan | 6 Luna; **Extra High** for billing/security rules |
| 27 Dec 2026–1 Jan 2027 | Milestone 1: skeleton and offline billing first | Work on `milestone-1-skeleton-offline-billing`. Add the Vite shell and real package scripts, create CI by 28 Dec, and deploy the skeleton to Vercel by 1 Jan. Implement IndexedDB helper profiles, inclusive start/end dates, expected schedules, attendance/quantity entries, history, effective rates, prorated attendance bill, paid leave/override, advances/carry, and “Why this amount?”. Include start/end mid-month tests. Open a PR and request `@codex review`. | Build, Test, Review, Automate, Ship | 6 Luna; **Extra High** for billing/date logic and **High** for the skeleton/UI |
| 2–8 Jan 2027 (week 2) | Milestone 2: shared statement and disputes | Work on `milestone-2-shared-statement`. Add Supabase RLS and scoped Edge Functions; fragment-based helper token removal and POST body handling; separate owner token; 30-day expiry/revocation and cleanup; clear bearer warning; per-day and per-advance confirmation/dispute; owner resolution; changed-row confirmation resets; Hindi statement text and speech fallback. Open a PR and request `@codex review`. Exit when A16–A22 and cross-statement isolation checks pass. | Build, Test, Review | 6 Luna; **Extra High** for token/RLS/Edge Function security, **High** for statement UI |
| 9–15 Jan 2027 | Milestone 3: Today, backup, and usability | Work on `milestone-3-today-backup-usability`. Finish Today, one-tap mark-as-usual with undo, English/Hindi copy, themes, touch/contrast checks, rate/schedule correction, draft/ready states, and passphrase-protected JSON export/import with preview and atomic restore. Open a PR and request `@codex review`. Exit when A15, A23–A27, and backup criteria pass. | Build, Test, Review | 6 Luna; **High** for integration/backup work, **Medium** for UI polish |
| 16–20 Jan 2027 | Milestone 4: acceptance and security pass | Work on `milestone-4-acceptance-security`. Run billing boundary tests; verify IndexedDB/offline and backup failures; test token scopes, fragment handling, expiry, revocation, retention cleanup, retries, independent confirmations and republish resets; test phone viewport and Hindi voice fallback. Open a PR and request `@codex review`. | Test, Review, Automate | 6 Luna; **Extra High** for security and high-impact edge cases, **High** for regression triage |
| 21–23 Jan 2027 | Milestone 5: document and release preparation | Work on `milestone-5-release-prep`. Finish README/setup, privacy/data-flow and backup notes, challenge evidence, Vercel/Supabase instructions, secret checklist, and release checklist. Verify clean Git history and production build. Refine repeatable test/build CI. Open a PR and request `@codex review`. | Document, Automate, Ship | 6 Luna; **High** for final secret/privacy review, **Medium** for docs and automation |
| 24 Jan 2027 | Milestone 6: submit | Work on `milestone-6-submission`. Update `evidence.md` with actual release/submission results and open a PR; request `@codex review`. Deploy the release candidate if ready and submit to the Build with Codex challenge by the deadline. | Ship, Document | 6 Luna; **Medium** for checklist/submission work; use browser/computer control only if the submission flow requires it |

## Eight-stage map and useful Codex capabilities

| Stage | Date window | Work in this project | Useful Codex capability | Suggested model / effort |
| --- | --- | --- | --- | --- |
| Understand | 26 Dec 2026 | Turn owner answers into users, workflows, boundaries, and decisions. | Conversation context, requirement elicitation, summarizing decisions | 6 Luna; **Extra High** |
| Plan | 26 Dec 2026 | Define lifecycle/proration, leave allocation, token permissions, backup policy, acceptance criteria, risks, and dates. | Structured reasoning, edge-case enumeration, architecture planning | 6 Luna; **Extra High** |
| Build | 27 Dec 2026–15 Jan 2027 | Deploy a Vercel skeleton by 1 Jan, build offline billing first, then week-2 sharing, Today, and backup/restore. | Workspace file editing, code generation, dependency/API inspection | 6 Luna; **Extra High** for billing/security, **High** for UI |
| Test | 27 Dec 2026–20 Jan 2027 | Verify start/end proration, month/rate boundaries, leave overrides, offline storage, backup restore, link security, confirmations, and speech fallback. | Test authoring, terminal execution with `npm.cmd`, browser/device inspection | 6 Luna; **Extra High** for calculations/security, **High** for UI regression |
| Review | Each milestone PR, 27 Dec 2026–24 Jan 2027 | Review each milestone diff against acceptance criteria and privacy/security rules. | GitHub PR review with `@codex review`, adversarial security review, diff inspection | 6 Luna; **Extra High** for security, **High** for product review |
| Document | 26 Dec 2026 and 21–24 Jan 2027 | Maintain spec, agent instructions, setup/privacy/backup notes, and truthful challenge evidence. | Markdown authoring, summarization, change-log/evidence maintenance | 6 Luna; **High** |
| Ship | 1 Jan and 21–24 Jan 2027 | Deploy the skeleton by 1 Jan; prepare the final Vercel/Supabase release and submit by 24 Jan. | Terminal/Git workflow, deployment guidance, browser/computer use for the actual submission flow | 6 Luna; **High** |
| Automate | CI by 28 Dec 2026, then 16–23 Jan 2027 | Add CI as soon as package scripts exist and keep test/build checks repeatable through release. | GitHub Actions authoring, script/workflow inspection, terminal verification | 6 Luna; **High** |

## Dependencies and schedule risks

- Milestone 1 must put a working skeleton on Vercel by 1 January while prioritizing the local billing rules and tests.
- Add CI by 28 December after package scripts exist; don't invent script names before scaffolding.
- The week-2 share milestone depends on the local bill and its calculation breakdown being stable by 1 January.
- The no-login share model requires the separate owner token and Edge Function authorization path in the specification. Do not ship a helper token with owner permissions.
- A one-phone, no-sync app can lose local data if the phone or browser storage and backup are lost. Protect exports with a passphrase; a lost passphrase makes the backup unusable.
- The remote deletion timer is 30 days after expiry or revocation. The owner app must sync disputes locally and prompt the owner to resolve them before deletion.
- Hindi speech depends on a browser/OS Hindi voice; keep the visible Hindi text fallback in the release criteria.
- Submission must happen on 24 January 2027. Keep 21–23 January for fixes and release preparation, not new optional features.

## Milestone branch and review workflow

- Use one branch and one PR per milestone, branching from the latest `main` after the prior milestone PR merges. Suggested branches are listed in the timeline.
- Request `@codex review` on every milestone PR. Address findings before merge; if the review integration is unavailable, record that in the PR and run the documented local checks.
- Keep main green with CI. Do not push milestone work directly to `main`.

## Planned Codex skill and scheduled task

- **Skill to plan/create:** `Ghar Saathi Milestone PR Review`. It reads the milestone diff, `docs/spec.md`, and `AGENTS.md`; checks acceptance criteria, billing edge cases, token scoping, privacy, and actual test evidence; then reports findings and missing checks. It is review-only and must not commit, merge, deploy, or access secrets. Create it during Milestone 1 before the first implementation PR review.
- **Scheduled task to plan:** every day at **19:00 Asia/Kolkata**, 28 December 2026 through 23 January 2027, review the active milestone checklist and GitHub PR/CI status and report blockers plus the next day's priority. The task is read-only and must not push, merge, deploy, or edit repository files.

## If week 1 slips, cut in this order

1. Drop decorative motion, illustrations, and onboarding polish. Keep an accessible basic layout and both simple themes.
2. Defer preset examples for cook/newspaper; keep the reusable attendance/quantity types and maid/milk first path.
3. Move “Mark as usual” to Milestone 3 if needed; keep ordinary manual entry in Milestone 1.
4. Keep Hindi statement text, and defer only browser speech playback if implementation time is still short.

Keep the Vercel skeleton deadline, CI, active-date proration, core billing/advance rules, change history, and their tests. Do not cut the shared-statement token isolation or privacy checks to make up schedule.
