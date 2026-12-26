# Ghar Saathi milestone plan

**Planning date:** 26 December 2026 (UTC date). Dates below are calendar dates for the challenge and assume India time for app behavior. **Submission deadline: 24 January 2027.**

The schedule puts offline billing first, the shared statement in week 2, and the final submission on the stated deadline. No app code is being created in this planning task.

## Dated milestones

| Dates | Milestone | Deliverables and exit check | Stages | Suggested model / effort |
| --- | --- | --- | --- | --- |
| 26 Dec 2026 | Lock product baseline | Apply the owner's decisions for paid leave, date-effective salary calculation, settlement readiness, retention, bearer-link warning, and JSON backup. Confirm one-off schedule exceptions. No source code. | Understand, Plan | 6 Luna; **medium** for requirements and **high** for billing/security rules |
| 27 Dec 2026–1 Jan 2027 | Offline helper ledger and billing first | Create React/Vite/Tailwind shell and IndexedDB schema; attendance and quantity profiles; schedule and daily records; edit history; effective-dated rates; month bill; advances and carry-forward; “Why this amount?”; local operation after first load. Exit when the local acceptance criteria A1–A12 pass. | Build, Test, Review | 6 Luna; **high** for billing/date logic, **medium** for UI wiring |
| 2–8 Jan 2027 (week 2) | Share statement and disputes | Add Supabase tables with RLS, narrowly scoped Edge Functions, separate helper/owner tokens, 30-day expiry and revocation, clear warning before sharing, statement snapshot, confirm/dispute flow, owner resolution, and cleanup 30 days after expiry/revocation. Add Hindi text and browser speech fallback. Exit when A13–A19 and cross-statement isolation checks pass. | Build, Test, Review | 6 Luna; **high** for token/RLS/Edge Function security, **medium** for speech and statement UI |
| 9–15 Jan 2027 | Complete the daily product experience | Finish Today, English/Hindi copy, themes, touch/contrast checks, rate and schedule correction flows, draft/ready states, empty/error/offline states, and passphrase-protected JSON export/import with preview and atomic restore. Exit when A22 and the UX criteria pass. | Build, Test, Review | 6 Luna; **medium** for UI and integration work, **high** for backup/security and calculation regressions |
| 16–20 Jan 2027 | Acceptance and security pass | Run billing boundary tests; verify IndexedDB persistence/offline behavior and backup restore failures; test token scopes, expiry, revocation, retention cleanup, retries, and statement data scope; test on a phone viewport and with/without Hindi voice; fix findings. | Test, Review, Automate | 6 Luna; **high** for security review and high-impact edge cases, **medium** for regression triage |
| 21–23 Jan 2027 | Document and release preparation | Finish README/setup instructions, privacy/data-flow and backup notes, challenge evidence, Vercel/Supabase deployment instructions, secret configuration checklist, and release checklist. Verify clean Git history and a production build. Create or refine repeatable test/build scripts or CI automation. | Document, Automate, Ship | 6 Luna; **medium** for docs and automation, **high** for final secret/privacy review |
| 24 Jan 2027 | Submit | Deploy the release candidate if deployment is ready, capture the real submission evidence, and submit to the Build with Codex one-month challenge. Update `evidence.md` with what actually happened. | Ship, Document | 6 Luna; **medium** for the checklist and submission materials; use browser/computer control only if the submission flow requires it |

## Eight-stage map and useful Codex capabilities

| Stage | Date window | Work in this project | Useful Codex capability | Suggested model / effort |
| --- | --- | --- | --- | --- |
| Understand | 26 Dec 2026 | Turn owner answers into users, workflows, boundaries, and decisions. | Conversation context, requirement elicitation, summarizing decisions | 6 Luna; medium |
| Plan | 26 Dec 2026 | Define formulas, statement permissions, backup policy, acceptance criteria, risks, and dates. | Structured reasoning, edge-case enumeration, architecture planning | 6 Luna; high |
| Build | 27 Dec 2026–15 Jan 2027 | Build offline billing first, then week-2 sharing, then Today and backup/restore. | Workspace file editing, code generation, dependency/API inspection | 6 Luna; high for billing/security, medium for UI |
| Test | 27 Dec 2026–20 Jan 2027 | Verify formulas, month/rate boundaries, offline storage, backup restore, links, disputes, and speech fallback. | Test authoring, terminal execution with `npm.cmd`, browser/device inspection | 6 Luna; high for calculations/security, medium for UI regression |
| Review | 27 Dec 2026–20 Jan 2027 | Review billing breakdowns, backup handling, privacy boundaries, token permissions, usability, and release changes. | Code review, adversarial security review, diff inspection | 6 Luna; high for security, medium for product review |
| Document | 26 Dec 2026 and 21–24 Jan 2027 | Maintain spec, agent instructions, setup/privacy/backup notes, and truthful challenge evidence. | Markdown authoring, summarization, change-log/evidence maintenance | 6 Luna; medium |
| Ship | 21–24 Jan 2027 | Prepare Vercel/Supabase release, check configuration, and make the challenge submission by 24 Jan. | Terminal/Git workflow, deployment guidance, browser/computer use for the actual submission flow | 6 Luna; medium |
| Automate | 16–23 Jan 2027 | Make existing test/build/backup checks repeatable and add CI/release checks if the repository setup supports them. | Script/workflow authoring and terminal verification | 6 Luna; medium |

## Dependencies and schedule risks

- Apply the confirmed billing and security choices from 26 December before implementing dependent behavior; keep one-off non-service dates explicit in the schedule UI.
- The week-2 share milestone depends on the local bill and its calculation breakdown being stable by 1 January.
- The no-login share model requires the separate owner token and Edge Function authorization path in the specification. Do not ship a helper token with owner permissions.
- A one-phone, no-sync app can lose local data if the phone or browser storage and backup are lost. Protect exports with a passphrase; a lost passphrase makes the backup unusable.
- The remote deletion timer is 30 days after expiry or revocation. The owner app must sync disputes locally and prompt the owner to resolve them before deletion.
- Hindi speech depends on a browser/OS Hindi voice; keep the visible Hindi text fallback in the release criteria.
- Submission must happen on 24 January 2027. Keep 21–23 January for fixes and release preparation, not new optional features.
