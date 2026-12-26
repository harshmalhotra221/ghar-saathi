# Ghar Saathi milestone plan

**Planning date:** 26 December 2026 (UTC date). Dates below are calendar dates for the challenge and assume India time for app behavior. **Submission deadline: 24 January 2027.**

The schedule puts offline billing first, the shared statement in week 2, and the final submission on the stated deadline. No app code is being created in this planning task.

## Dated milestones

| Dates | Milestone | Deliverables and exit check | Stages | Suggested model / effort |
| --- | --- | --- | --- | --- |
| 26 Dec 2026 | Lock product baseline | Review `docs/spec.md`; confirm attendance schedules, leave policy, mid-month salary proration, “ready to settle,” owner-token handling, retention, and backup decision. No source code. | Understand, Plan | GPT-6 Codex (or strongest available coding model); **medium** for requirements and **high** for resolving billing/security rules |
| 27 Dec 2026–1 Jan 2027 | Offline helper ledger and billing first | Create React/Vite/Tailwind shell and IndexedDB schema; attendance and quantity profiles; schedule and daily records; edit history; effective-dated rates; month bill; advances and carry-forward; “Why this amount?”; local operation after first load. Exit when the local acceptance criteria A1–A12 pass. | Build, Test, Review | GPT-6 Codex; **high** for billing/date logic, **medium** for UI wiring |
| 2–8 Jan 2027 (week 2) | Share statement and disputes | Add Supabase tables with RLS, narrowly scoped Edge Functions, separate helper/owner tokens, 30-day expiry and revocation, statement snapshot, confirm/dispute flow, owner resolution, Hindi text and browser speech fallback. Exit when A13–A19 and cross-statement isolation checks pass. | Build, Test, Review | GPT-6 Codex; **high** for token/RLS/Edge Function security, **medium** for speech and statement UI |
| 9–15 Jan 2027 | Complete the daily product experience | Finish Today, English/Hindi copy, themes, touch/contrast checks, rate and schedule correction flows, draft/final bill states, and empty/error/offline states. Review against the open decisions and revise the spec if a policy changes. | Build, Test, Review | GPT-6 Codex; **medium** for UI and integration work, **high** for calculation regressions |
| 16–20 Jan 2027 | Acceptance and security pass | Run billing boundary tests; verify IndexedDB persistence/offline behavior; test all token scopes, expiry, revocation, retries, and information returned by the shared endpoint; test on a phone viewport and with/without Hindi voice; fix findings. | Test, Review, Automate | GPT-6 Codex; **high** for security review and high-impact edge cases, **medium** for regression triage |
| 21–23 Jan 2027 | Document and release preparation | Finish README/setup instructions, privacy/data-flow notes, challenge evidence, Vercel/Supabase deployment instructions, secret configuration checklist, and release checklist. Verify clean Git history and a production build. Create or refine repeatable test/build scripts or CI automation. | Document, Automate, Ship | GPT-6 Codex; **medium** for docs and automation, **high** for final secret/privacy review |
| 24 Jan 2027 | Submit | Deploy the release candidate if deployment is ready, capture the real submission evidence, and submit to the Build with Codex one-month challenge. Update `evidence.md` with what actually happened. | Ship, Document | GPT-6 Codex; **medium** for the checklist and submission materials; use browser/computer control only if the submission flow requires it |

## Eight-stage map and useful Codex capabilities

| Stage | Date window | Work in this project | Useful Codex capability | Suggested model / effort |
| --- | --- | --- | --- | --- |
| Understand | 26 Dec 2026 | Turn owner answers into users, workflows, boundaries, and unresolved decisions. | Conversation context, requirement elicitation, summarizing decisions | GPT-6 Codex; medium |
| Plan | 26 Dec 2026 | Define formulas, statement permissions, acceptance criteria, risks, and dates. | Structured reasoning, edge-case enumeration, architecture planning | GPT-6 Codex; high |
| Build | 27 Dec 2026–15 Jan 2027 | Build offline billing first, then week-2 sharing, then Today and usability. | Workspace file editing, code generation, dependency/API inspection | GPT-6 Codex; high for billing/security, medium for UI |
| Test | 27 Dec 2026–20 Jan 2027 | Verify formulas, month/rate boundaries, offline storage, links, disputes, and speech fallback. | Test authoring, terminal execution with `npm.cmd`, browser/device inspection | GPT-6 Codex; high for calculations/security, medium for UI regression |
| Review | 27 Dec 2026–20 Jan 2027 | Review billing breakdowns, privacy boundaries, token permissions, usability, and release changes. | Code review, adversarial security review, diff inspection | GPT-6 Codex; high for security, medium for product review |
| Document | 26 Dec 2026 and 21–24 Jan 2027 | Maintain spec, agent instructions, setup/privacy notes, and truthful challenge evidence. | Markdown authoring, summarization, change-log/evidence maintenance | GPT-6 Codex; medium |
| Ship | 21–24 Jan 2027 | Prepare Vercel/Supabase release, check configuration, and make the challenge submission by 24 Jan. | Terminal/Git workflow, deployment guidance, browser/computer use for the actual submission flow | GPT-6 Codex; medium |
| Automate | 16–23 Jan 2027 | Make existing test/build checks repeatable and add CI/release checks if the repository setup supports them. | Script/workflow authoring and terminal verification | GPT-6 Codex; medium |

## Dependencies and schedule risks

- Resolve the open billing and security choices in the 26 December planning milestone before implementing dependent behavior.
- The week-2 share milestone depends on the local bill and its calculation breakdown being stable by 1 January.
- The no-login share model requires the separate owner token and Edge Function authorization path in the specification. Do not ship a helper token with owner permissions.
- A one-phone, no-sync app can lose local data if the phone or browser storage is lost. Decide whether manual export/restore is required before real use.
- Hindi speech depends on a browser/OS Hindi voice; keep the visible Hindi text fallback in the release criteria.
- Submission must happen on 24 January 2027. Keep 21–23 January for fixes and release preparation, not new optional features.
