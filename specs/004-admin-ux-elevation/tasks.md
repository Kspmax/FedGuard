---
description: "Task list for Admin Governance Console UX & Guided Run Elevation (004-admin-ux-elevation)"
---

# Tasks: Admin Governance Console UX & Guided Run Elevation

**Input**: Design documents from `/specs/004-admin-ux-elevation/`

## Phase 1: Shared UI Fix

- [X] T001 Fix `StatTile` long value clipping (`min-w-0` + `truncate tabular-nums`) in `health-fednet/nextjs-frontend/components/ui/StatTile.js`

## Phase 2: User Story 1 — Full Admin Training Control & Anchored Tour

- [X] T002 [US1] Add `#admin-quickrun` command strip with `+1 Round`, `+5 Rounds`, `Pause`/`Resume`, `Stop`, and `Reset R0` powered by a unified `runAdminTrainingAction` helper in `health-fednet/nextjs-frontend/app/admin/page.js`
- [X] T003 [US1] Update `adminTourSteps` to spotlight `#admin-quickrun`, `#hyperparameters`, `#fleet-card`, `#security-policies`, and `#consent-artifacts` (with post-run export/analytics/monitor actions) in `health-fednet/nextjs-frontend/app/admin/page.js`

## Phase 3: User Story 2 — Plain-English Admin Clarity & Clean Layout

- [X] T004 [US2] Format `Model Checkpoint` hash compactly inside `StatTile`, add 1-line plain-English helper descriptions under every hyperparameter input + clearer presets, render clean empty state inside `#approval-queue`, and move `Schema` modal button cleanly into the system status strip in `health-fednet/nextjs-frontend/app/admin/page.js`

## Phase 4: Verification & Deployment

- [X] T005 Verify `npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build` exits with code `0`
- [X] T006 Commit `specs/004-admin-ux-elevation/*`, `components/ui/StatTile.js`, and `app/admin/page.js` to `main` and push to `origin` (`Kspmax/FedGuard`)
