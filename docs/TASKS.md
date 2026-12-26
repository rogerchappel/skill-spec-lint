# Tasks

- [x] Scaffold package metadata.
- [x] Add product docs and acceptance criteria.
- [x] Add reusable skill instructions.
- [x] Implement deterministic audit rules.
- [x] Add fixtures and tests.
- [x] Add CLI and smoke command.
- [x] Add safety notes and release candidate checklist.
- [ ] Verify published CLI parity: once `skill-spec-lint` is available from npm, run `npx skill-spec-lint ./SKILL.md` and `node bin/cli.js ./SKILL.md` from the same checkout; confirm both produce equivalent audit status and exit code. Record the package version and results before treating the registry-backed usage as verified.
