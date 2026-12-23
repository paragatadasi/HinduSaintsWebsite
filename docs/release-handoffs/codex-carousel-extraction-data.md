# Release Handoff: codex/carousel-extraction-data

- Status: ready
- Branch: `codex/carousel-extraction-data`
- Commit: `ed2a67686b41ada17a33343f83c8113f6a554912`
- Owner/agent: `Nadi`
- Bundle priority: immediate release candidate

## Summary

- Private agent-reviewed carousel biography extractions with independent metadata, section, image and story reviews

## Verification

- dev:check and codex:verify passed. 1068 tests passed, zero failed, one skipped. Disposable PostgreSQL and authenticated HTTP checks passed.

## Deploy Notes

- Migrations: 20261113000000_carousel_extraction. Additive tables. Run in deployment migration phase.
- Environment variables: none
- Data/backfill/release steps: No backfill. Agent ingestion starts after deployment.
- Queue/deploy trigger: ready now

## Risk And Conflicts

- Shared areas touched: prisma/schema.prisma and lib/saint-merge-service.ts
- Expected conflicts: none
- Rollback notes: revert `ed2a676` and any dependent release commits

## Release Captain Notes

- Integrated into `main`: pending
- Pushed to `main`: no
- Merged to `deploy`: pending
- Production workflow: pending
