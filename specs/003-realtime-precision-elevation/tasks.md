---
description: "Task list for Real-Time Precision Elevation Across All Pages (003-realtime-precision-elevation)"
---

# Tasks: Real-Time Precision Elevation Across All Pages

**Input**: Design documents from `/specs/003-realtime-precision-elevation/`  
**Prerequisites**: `plan.md`, `spec.md`, `quickstart.md`

## Phase 1: Foundational Real-Time Sync & Shared UI Infrastructure

**Purpose**: Create reusable visibility-aware polling + live sync telemetry badge and ensure shared shell handles narrow screens cleanly.

- [X] T001 [P] Create `useLiveSync` hook (latency timing, wall-clock timestamp, `document.visibilitychange` auto-pause/resume, concurrency guard, manual `syncNow`) in `health-fednet/nextjs-frontend/lib/useLiveSync.js`
- [X] T002 [P] Create `LiveSyncBadge` component (`Live` / `Paused` indicator, `Synced HH:MM:SS`, latency `ms`, interval toggle/manual refresh trigger) in `health-fednet/nextjs-frontend/components/LiveSyncBadge.js`
- [X] T003 [P] Unify topbar spacing/overflow safety and `FedGuard` naming defaults in `health-fednet/nextjs-frontend/components/ui/AppShell.js` and `health-fednet/nextjs-frontend/app/layout.js`

---

## Phase 2: User Story 1 — Real-Time Continuous Monitoring & Auto-Run (`/dashboard` & `/`) (Priority: P1)

**Goal**: Enable live continuous Auto-Run streaming on `/dashboard`, mutual-exclusion `isStepping` request lock, live polling on `/dashboard` and `/`, and crisp inline error feedback.

- [X] T004 [US1] Wire `useLiveSync` + `LiveSyncBadge` into `health-fednet/nextjs-frontend/app/dashboard/page.js` with configurable interval (`4s` / `Manual`), tabular numeric alignment, and unified `FedGuard` branding
- [X] T005 [US1] Add **Auto-Run (Live)** continuous training loop + `isStepping` request lock + auto-halt on `round >= totalRounds`, `epsilon >= maxEpsilon`, `isPaused`, `isStopped`, or HTTP `401/403` error alert in `health-fednet/nextjs-frontend/app/dashboard/page.js`
- [X] T006 [P] [US1] Wire `useLiveSync` (5s visibility-aware) + `LiveSyncBadge` + tabular metrics + consistent `FedGuard` footer/header in `health-fednet/nextjs-frontend/app/page.js`

---

## Phase 3: User Story 2 — Clinical Precision on Screener & Analytics (`/dashboard` & `/analytics`) (Priority: P1)

**Goal**: Provide full 13-biomarker access with unit ranges & clinical risk stratification on `/dashboard`, plus Youden's J optimal threshold & Specificity/Precision/F1 metrics on `/analytics`.

- [X] T007 [US2] Upgrade Live Cardiac CAD Screener inside `#training-card` in `health-fednet/nextjs-frontend/app/dashboard/page.js` with expandable **All 13 Biomarkers** (`UCI_CARDIAC_FEATURES`), LOINC/unit hints, and 3-tier clinical risk stratification (`Low`, `Borderline`, `High`)
- [X] T008 [P] [US2] Wire `useLiveSync` + `LiveSyncBadge`, dynamic `Optimal (J)` threshold preset (maximizing `TPR - FPR`), real-time `Specificity`, `Precision (PPV)`, and `F1 Score` badges, and `FedGuard` export naming in `health-fednet/nextjs-frontend/app/analytics/page.js`

---

## Phase 4: User Story 3 — Real-Time Governance, Minimal Login & Legal Parity (`/admin`, `/login`, `/cookies`) (Priority: P2)

**Goal**: Upgrade `/admin` with live telemetry, presets, parameter validation, and guided tour; elevate `/login` role switching without bloat; align `/cookies` branding and effective date.

- [X] T009 [P] [US3] Wire `useLiveSync` + `LiveSyncBadge`, DP/strategy presets (`Strict DP`, `ABDM Balanced`, `Fast Sync`), parameter range validation before broadcast, `id="fleet-card"` / `id="consent-artifacts"`, and `<HowToRunButton />` container tour in `health-fednet/nextjs-frontend/app/admin/page.js`
- [X] T010 [P] [US3] Elevate Sign-In role selector into crisp compact `Doctor` vs `Organization` pills and unify `FedGuard` metadata in `health-fednet/nextjs-frontend/app/login/page.js`
- [X] T011 [P] [US3] Unify `FedGuard` brand naming, metadata, and `15 December 2026` effective date in `health-fednet/nextjs-frontend/app/cookies/page.js`

---

## Phase 5: Verification & Deployment

- [X] T012 Run `npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build` and verify zero compile/bundling/TypeScript errors
- [X] T013 Commit all `specs/003-realtime-precision-elevation/*` artifacts and elevated frontend code to `main` and push to `origin` (`Kspmax/FedGuard`)
