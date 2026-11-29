# Contributing

Read the build plan in docs/superpowers/plans before editing. Coordinate changes to src/domain/types.ts with the planner and UI owners. Put behavior tests alongside domain logic or under tests. Keep fixtures clearly labeled and record the source and units of any new numerical claim.

ESLint caps production TypeScript modules at 250 lines, excluding blank lines and comments. Split by responsibility when a module reaches the limit. Keep related scenario tests together. See [ADR 003](docs/adr/003-module-boundaries.md).

Run npm ci, npm run lint, npm run typecheck, npm test, npm run build and npm run test:e2e with Chromium installed. Include commands, observed results, accessibility checks for UI changes and unresolved limitations in the pull request. Keep generated reports and credentials out of commits.
