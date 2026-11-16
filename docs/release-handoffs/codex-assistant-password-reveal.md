# Release Handoff: codex/assistant-password-reveal

- Status: ready
- Branch: `codex/assistant-password-reveal`
- Commit: `2e937970dfca454dba4e5149bc0c46aa2793f5b0`
- Owner/agent: `Citra`
- Bundle priority: immediate release candidate

## Summary

- Shuffle Guide reuses persistent room layout with region colors and separate Checklist / Missing board tabs.
- Assistant sign-in adds Show / Hide password, masked by default and on submit.

## Verification

- npm run dev:check passed twice; git diff --check passed; UI esbuild bundle passed. Browser visual QA unavailable: localhost connection timeout. Reuses existing layout and tab components.

## Deploy Notes

- Migrations: none
- Environment variables: none
- Data/backfill/release steps: none
- Queue/deploy trigger: ready now

## Risk And Conflicts

- Shared areas touched: Museum companion, assistant login UI, shared CSS and design documentation
- Expected conflicts: none
- Rollback notes: revert `2e93797` and any dependent release commits

## Release Captain Notes

- Integrated into `main`: pending
- Pushed to `main`: no
- Merged to `deploy`: pending
- Production workflow: pending
