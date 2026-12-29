# Release Candidate

Repo: https://github.com/rogerchappel/skill-spec-lint
Branch: release-candidate/skill-spec-lint
Classification: ship

## Verification
- npm test: pass
- npm run check: pass
- npm run smoke: pass
- Published CLI parity: unverified; `npm view skill-spec-lint version --json` returned registry E404 on 2026-12-29, so no package version was available for comparison.

## Scope
Initial public build with local-first CLI, fixtures, tests, docs, safety notes, and reusable SKILL.md instructions.
