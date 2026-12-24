# Release Handoff: codex/carousel-import-ui

- Status: ready
- Branch: `codex/carousel-import-ui`
- Commit: `2717e88b6f48c826fb15f0c6e13394ce1245962a`
- Owner/agent: `Nadi`
- Bundle priority: immediate release candidate

## Summary

- Protected carousel extraction chooser, JSON import, and saved read-back interface for the archive pilot

## Verification

- dev:check passed. codex:verify passed. Full suite 1070 passed, zero failed, one skipped. Authenticated PostgreSQL/API/page checks passed including stale source, size bound and idempotent retry.

## Deploy Notes

- Migrations: none
- Environment variables: none
- Data/backfill/release steps: Requires previously deployed carousel extraction migration. No backfill. Archivalist signs in and selects a matched carousel before private import.
- Queue/deploy trigger: ready now

## Risk And Conflicts

- Shared areas touched: app/admin/instagram/page.tsx queue link; new nested extraction pages; extraction runbook and pilot handoff
- Expected conflicts: none
- Rollback notes: revert `2717e88` and any dependent release commits

## Release Captain Notes

- Integrated into `main`: pending
- Pushed to `main`: no
- Merged to `deploy`: pending
- Production workflow: pending
