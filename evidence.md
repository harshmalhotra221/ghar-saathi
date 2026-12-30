# Project evidence

Values below describe work actually performed. Dates use the UTC calendar date returned by the session clock. Model/effort/token fields are not estimates; unavailable values are written as `not available`.

| Date | Stage | Model | Effort | Tokens | Codex capability | Why it was useful |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-26 | Understand | 6 Luna | Extra High | not available | Conversation and requirement elicitation | Captured the owner's answers about household use, daily records, billing, sharing, language, and exclusions. |
| 2026-12-26 | Plan | 6 Luna | Extra High | not available | Structured planning and edge-case analysis | Converted the answers into formulas, security boundaries, acceptance criteria, risks, and dated milestones. |
| 2026-12-26 | Document | 6 Luna | Extra High | not available | Workspace file editing and Git CLI | Created the product spec, agent rules, milestone plan, evidence log, and first documentation commit. |
| 2026-12-26 | Plan | 6 Luna | Extra High | not available | Requirements update and edge-case analysis | Applied the owner's confirmed leave, salary, settlement, retention, link-warning, and backup decisions to the plan. |
| 2026-12-26 | Document | 6 Luna | Extra High | not available | Workspace file editing | Updated the spec, agent rules, and milestones, and kept the planning task free of app code. |
| 2026-12-26 | Review | 6 Luna | Extra High | not available | Diff and cross-document inspection | Checked that the confirmed decisions, backup requirements, security retention, milestone dates, and evidence fields agree across the updated documents. |
| 2026-12-26 | Plan | 6 Luna | Extra High | not available | Structured planning and acceptance-criteria design | Added helper active dates/proration, automatic paid leave with overrides, row-level confirmations, fragment-token handling, CI/PR workflow, a skill/task plan, and week-one cuts. |
| 2026-12-26 | Document | 6 Luna | Extra High | not available | Workspace file editing | Updated the spec, agent instructions, and milestone plan without creating app code. |
| 2026-12-26 | Review | 6 Luna | Extra High | not available | Diff and cross-document inspection | Checked acceptance criteria, stage mapping, milestone dates, token handling, and implementation boundaries for consistency. |
| 2026-12-26 | Plan | 6 Luna | High | not available | Milestone planning and effort calibration | Set High as the default effort and restricted Extra High to security work and hard bugs before starting Milestone 1. |
| 2026-12-26 | Document | 6 Luna | High | not available | Workspace file editing | Updated the milestone plan to use the requested effort guidance. |
| 2026-12-27 | Build | 6 Luna | High | not available | Vite scaffolding and workspace editing | Created the React/TypeScript Vite shell and added Tailwind, a smoke-test setup, and product-specific shell content. |
| 2026-12-27 | Automate | 6 Luna | High | not available | GitHub Actions workflow authoring | Added CI for install, test, lint, and build checks on main, milestone branches, and pull requests. |
| 2026-12-27 | Test | 6 Luna | High | not available | Windows terminal execution with `npm.cmd` | `npm.cmd test` passed 1 test; `npm.cmd run lint` and `npm.cmd run build` completed successfully. |
| 2026-12-27 | Document | 6 Luna | High | not available | Skill creation and validation | Created the project-local milestone PR review skill and validated it with the skill-creator `quick_validate.py` script. |
| 2026-12-30 | Plan | not available | High | not available | Requirement reconciliation and milestone planning | Replanned Milestone 1 through the 8 Jan maid-billing gate, shared statements through 17 Jan, voice/Today/backup/testing through 23 Jan, and submission by 26 Jan; made quantity conditional on finishing the maid flow first. |
| 2026-12-30 | Document | not available | High | not available | Workspace editing and cross-document review | Updated `docs/spec.md`, `AGENTS.md`, and `docs/milestones.md` for the current implementation boundary, Supabase-only shared backend, bilingual browser speech, and staged test plan. |
| 2026-12-30 | Review | not available | High | not available | Lockfile inspection and local CI-status check | npm's package-lock-only normalization changed only optional nested lock metadata/package entries with no manifest or resolved-version change; `npm.cmd install --package-lock-only --ignore-scripts --offline --no-audit --no-fund` completed. Latest remote CI could not be verified: `gh` is unavailable and the GitHub API hostname did not resolve in the shell. |
