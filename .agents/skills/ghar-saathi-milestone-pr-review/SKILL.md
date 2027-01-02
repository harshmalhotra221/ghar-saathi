---
name: ghar-saathi-milestone-pr-review
description: Review Ghar Saathi milestone pull requests against product scope, billing rules, test evidence, and privacy/security boundaries.
---

# Ghar Saathi Milestone PR Review

Use this skill for a requested review of a Ghar Saathi milestone pull request. Keep the review read-only.

## Review workflow

1. Read `AGENTS.md`, `docs/spec.md`, and `docs/milestones.md`. Identify the milestone and its acceptance criteria.
2. Inspect the PR diff against its base branch, relevant tests, CI results, and `evidence.md`. Read only the files needed to assess changed behavior.
3. Look for concrete regressions in:
   - Scope and the milestone's acceptance criteria.
   - Helper active-date boundaries, attendance proration, effective-dated rates, date-ordered paid leave and overrides, quantity zero versus missing, advances/carry-forward, and final rounding.
   - Offline persistence, audit history, and encrypted backup import/export.
   - Shared-statement token fragment handling, token permissions, statement isolation, RLS/Edge Functions, expiry/deletion, disputes, individual confirmations, and reset behavior after republishing changed rows.
   - Privacy: names/notes/financial values in logs, cross-statement data, phone numbers, keys, or backup files in Git.
   - Missing or misleading test evidence. On Windows, use `npm.cmd` and the scripts actually defined in `package.json` if running checks is useful.
4. Report only actionable findings. Give each finding a severity, a short explanation, and the changed file/line. Separate findings from tests/CI that were not run or could not be observed.

## Boundaries

- Do not edit files, commit, push, merge, deploy, request credentials, or inspect secrets during a review.
- Do not claim a test passed unless the CI result or local command output proves it.
- If a behavior is ambiguous in the spec, call out the exact ambiguity instead of inventing a requirement.
- Use High effort by default. Use Extra High only for security work or hard bugs.
