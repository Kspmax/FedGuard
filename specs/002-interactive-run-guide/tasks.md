---
description: "Task list for Interactive Step-by-Step Run Guide (002-interactive-run-guide)"
---

# Tasks: Interactive Step-by-Step Run Guide

**Input**: Design documents from `/specs/002-interactive-run-guide/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

## Phase 1: Setup & Anchors

**Purpose**: Ensure stable container IDs exist across all target routes so spotlight positioning never fails or selects narrow heading text alone.

- [X] T001 [P] Add wrapper container IDs `id="hero-section"` and `id="network-section"` on `<section>` containers in `health-fednet/nextjs-frontend/app/page.js`
- [X] T002 [P] Add `id="export-actions"` wrapper around topbar export/checkpoint buttons in `health-fednet/nextjs-frontend/app/dashboard/page.js`
- [X] T003 [P] Add `id="analytics-export-btn"` on the Export Report button in `health-fednet/nextjs-frontend/app/analytics/page.js`

---

## Phase 2: Foundational Spotlight & Step-Above-Container Engine

**Purpose**: Core reusable `GuidedTour` + `HowToRunButton` component rendered via portal with smooth scroll, live bounding-box tracking, spotlight ring, and above-container placement.

- [X] T004 Implement `GuidedTour` portal overlay, smoothed `scrollIntoView` transition, `getBoundingClientRect()` scroll/resize tracker, above-container popover geometry with viewport edge clamp + automatic below-fallback if top clearance is insufficient, pointer arrow, dot progress indicators, and keyboard navigation (`Escape`, `ArrowRight`, `ArrowLeft`) in `health-fednet/nextjs-frontend/components/HowToRunModal.js`
- [X] T005 Update `HowToRunButton` in `health-fednet/nextjs-frontend/components/HowToRunModal.js` to accept `{ steps, tourKey, autoStartOnQuery, size, variant, label }` props (while keeping sensible default steps if none are passed) and replace the static centered modal completely

---

## Phase 3: User Story 1 — Container-Anchored Dashboard Run Walkthrough (Priority: P1)

**Goal**: Stepping through `/dashboard` spotlights each container and places step cards above them to explain Start (`+1`/`+5`), Pause, Stop, Reset, Hospital Fleet, Live Metrics, Privacy Budget, and Audit Logs.

- [X] T006 [US1] Define dashboard training step definitions in `health-fednet/nextjs-frontend/app/dashboard/page.js` targeting `#training-card` (with dynamic `isOrg` awareness prompting Doctor viewers to sign in as Organization or switch to FL Controls), `#nodes-card`, `#accuracy-card`, `#privacy-card`, and `#log-card`
- [X] T007 [US1] Wire `?tour=1` client query detection in `health-fednet/nextjs-frontend/app/dashboard/page.js` (without triggering Next.js `useSearchParams` Suspense errors) and connect `<HowToRunButton>` to launch the dashboard guided tour

---

## Phase 4: User Story 2 — Post-Run Clinical Actions & Analytics Tour (Priority: P1)

**Goal**: Explicitly guide users on **what to do after a training run** (CAD risk screening, ROC/Fairness analytics validation, JSON/`.pt` export) and extend the container tour onto `/analytics`.

- [X] T008 [US2] Append **After the Run** steps to `health-fednet/nextjs-frontend/app/dashboard/page.js` targeting `#training-card` (Live CAD Screener test workflow) and `#export-actions` (Export JSON / `.pt` Checkpoint + direct button to `/analytics?tour=1`)
- [X] T009 [P] [US2] Add `<HowToRunButton>` + `?tour=1` auto-start and analytics tour steps (`#convergence-benchmark` → `#roc-auc` → `#clinical-matrix` → `#data-skew` → `#analytics-export-btn`) in `health-fednet/nextjs-frontend/app/analytics/page.js`

---

## Phase 5: User Story 3 — Home Page Orientation & Cross-Page Handoff (Priority: P2)

**Goal**: Clicking `How to Run` on `/` walks through the hero & consortium telemetry sections and launches directly into `/dashboard?tour=1`.

- [X] T010 [US3] Pass home overview steps (`#hero-section` → `#network-section` with one-click CTA to `/dashboard?tour=1`) to `<HowToRunButton>` in `health-fednet/nextjs-frontend/app/page.js`

---

## Phase 6: Polish & Verification

- [X] T011 Run production Next.js build (`npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build`) and verify zero build/bundling errors
- [X] T012 Commit Spec Kit artifacts (`specs/002-interactive-run-guide/*`) and updated frontend files to `main` and push to `origin` (`https://github.com/Kspmax/FedGuard.git`)
