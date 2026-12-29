# Tasks

- [x] Scaffold package metadata.
- [x] Add product docs and acceptance criteria.
- [x] Add reusable skill instructions.
- [x] Implement deterministic audit rules.
- [x] Add fixtures and tests.
- [x] Add CLI and smoke command.
- [x] Add safety notes and release candidate checklist.
- [ ] Verify published CLI parity: once `skill-spec-lint` is available from npm, run `npx skill-spec-lint ./SKILL.md` and `node bin/cli.js ./SKILL.md` from the same checkout; confirm both produce equivalent audit status and exit code. Record the package version and results before treating the registry-backed usage as verified.

Published CLI parity remains unverified: on 2026-12-29, `npm view skill-spec-lint version --json` returned registry E404 (`Not Found`). No published version was available to compare, so the package-backed commands were not run and the task remains open.
