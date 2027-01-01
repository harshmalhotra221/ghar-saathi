# Ghar Saathi milestone plan

**Planning date:** 31 December 2026 (India calendar date as supplied by the owner). Dates below are calendar dates for the challenge and assume India time for app behavior. **Submission deadline: 26 January 2027.**

The schedule puts offline billing first, the shared statement in week 2, and the final submission on the stated deadline. Milestone work uses **High** effort by default; use **Extra High** only for security work and hard bugs.

## Dated milestones

| Dates | Milestone | Deliverables and exit check | Stages | Suggested model / effort |
| --- | --- | --- | --- | --- |
| 31 Dec 2026 | Re-plan and resume Milestone 1 | Update the product/spec boundary and test plan for the 26 Jan submission. Inspect lockfile and latest CI status. Begin B1 with billing tests, then implement pure billing logic. | Understand, Plan, Test, Document | 6 Luna; **High** |
| 27 Dec 2026–8 Jan 2027 | Milestone 1: offline maid billing | Continue on `milestone-1-skeleton-offline-billing`. Skeleton, CI, and GitHub Pages deployment workflow are early deliverables (skeleton target 1 Jan). Complete offline maid profile, attendance, history, inclusive start/end dates, salary changes, prorated monthly billing, paid leave/overrides, advances/carry-forward, final rounding, and “Why this amount?” with tests. Only after the maid flow is complete, add milk/quantity if the schedule allows. Open a PR and request `@codex review`; deploy from `main` after review and merge. | Build, Test, Review, Automate, Ship | 6 Luna; **High** (Extra High only for security and hard bugs) |
| 9–17 Jan 2027 | Milestone 2: shared statement and disputes | Work on `milestone-2-shared-statement`. Add Supabase Postgres/RLS and scoped Edge Functions (no separate Node/Express server); fragment-based helper token handling; separate owner token; 30-day expiry/revocation and cleanup; bearer warning; per-day and per-advance confirmation/dispute; owner resolution; and changed-row confirmation resets. Open a PR and request `@codex review`. Exit when A16–A22 and cross-statement isolation checks pass. | Build, Test, Review | 6 Luna; **High** (Extra High only for security and hard bugs) |
| 18–23 Jan 2027 | Milestone 3: voice, Today, backup, and acceptance testing | Work on `milestone-3-voice-today-backup`. Add bilingual statement text/speech toggle with browser SpeechSynthesis only and missing-voice notice; Today and mark-as-usual; protected backup/restore; and finish acceptance, offline, phone-layout, and security test passes. Open a PR and request `@codex review`. | Build, Test, Review, Automate | 6 Luna; **High** (Extra High only for security and hard bugs) |
| 24–26 Jan 2027 | Release documentation and submission | Finish README and setup/privacy/deployment guidance, prepare the Evidence Pack, verify clean history and production build, update evidence with actual results, and submit to Build with Codex by 26 Jan. Open/request review on the release PR as applicable. | Document, Ship, Review | 6 Luna; **High** |

## Eight-stage map and useful Codex capabilities

| Stage | Date window | Work in this project | Useful Codex capability | Suggested model / effort |
| --- | --- | --- | --- | --- |
| Understand | 31 Dec 2026 | Reconcile existing decisions, current branch state, stack boundaries, and requested delivery dates. | Conversation context, requirement elicitation, summarizing decisions | 6 Luna; **High** |
| Plan | 31 Dec 2026 | Re-sequence maid billing first, conditional quantity, week-2 statements, Milestone 3 voice/Today/backup/testing, and 26 Jan submission. | Structured reasoning, edge-case enumeration, architecture planning | 6 Luna; **High** |
| Build | 27 Dec 2026–23 Jan 2027 | Deploy skeleton by 1 Jan; finish offline maid billing by 8 Jan; then statements by 17 Jan and voice/Today/backup by 23 Jan. | Workspace file editing, code generation, dependency/API inspection | 6 Luna; **High** (Extra High only for security and hard bugs) |
| Test | 31 Dec 2026–23 Jan 2027 | Begin with billing test-first work; continue with start/end proration, leave, rate and advance boundaries, offline storage, backup restore, statement security, confirmations, and speech fallback. | Test authoring, terminal execution with `npm.cmd`, browser/device inspection | 6 Luna; **High** (Extra High only for security and hard bugs) |
| Review | Each milestone PR, through 26 Jan 2027 | Review each milestone diff against acceptance criteria and privacy/security rules. | GitHub PR review with `@codex review`, adversarial security review, diff inspection | 6 Luna; **High** (Extra High only for security and hard bugs) |
| Document | 31 Dec 2026 and 24–26 Jan 2027 | Maintain spec, agent instructions, README/setup/privacy notes, Evidence Pack, and truthful challenge evidence. | Markdown authoring, summarization, change-log/evidence maintenance | 6 Luna; **High** |
| Ship | 1 Jan and 24–26 Jan 2027 | Deploy the skeleton to GitHub Pages by 1 Jan; prepare the final GitHub Pages/Supabase release and submit by 26 Jan. | Terminal/Git workflow, deployment guidance, browser/computer use for the actual submission flow | 6 Luna; **High** |
| Automate | CI already present; verify throughout Milestone 1 and release | Keep test, lint, and build checks repeatable in GitHub Actions and locally. | GitHub Actions authoring, script/workflow inspection, terminal verification | 6 Luna; **High** |

## Dependencies and schedule risks

- Milestone 1 must put a working skeleton on GitHub Pages by 1 January while prioritizing the local billing rules and tests.
- Add CI by 28 December after package scripts exist; don't invent script names before scaffolding.
- Shared statements depend on the maid bill and its calculation breakdown being stable by 8 January.
- The no-login share model requires the separate owner token and Edge Function authorization path in the specification. Do not ship a helper token with owner permissions.
- A one-phone, no-sync app can lose local data if the phone or browser storage and backup are lost. Protect exports with a passphrase; a lost passphrase makes the backup unusable.
- The remote deletion timer is 30 days after expiry or revocation. The owner app must sync disputes locally and prompt the owner to resolve them before deletion.
- Hindi speech depends on a browser/OS Hindi voice; keep the visible Hindi text fallback in the release criteria.
- Submission must happen by 26 January 2027. Keep 24–26 January for README, Evidence Pack, and submission, not new optional features.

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

Keep the GitHub Pages skeleton deadline, CI, active-date proration, core billing/advance rules, change history, and their tests. Do not cut the shared-statement token isolation or privacy checks to make up schedule.
