# Implementation Plan: Real-Time Precision Elevation Across All Pages

**Branch**: `003-realtime-precision-elevation` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## Summary

Elevate every route in FedGuard (`/`, `/login`, `/dashboard`, `/analytics`, `/admin`, `/cookies`) and shared chrome (`AppShell`, `layout.js`) to real-time, clinical-grade precision:
1. **Shared Visibility-Aware Live Sync Infrastructure (`lib/useLiveSync.js` + `components/LiveSyncBadge.js`)**: Single reusable hook measuring exact latency (`ms`), formatting `Synced HH:MM:SS`, pausing polling when `document.hidden === true`, and syncing immediately on foreground resume or manual click.
2. **Real-Time Continuous Training & 13-Biomarker Triage (`/dashboard`)**: Live `Auto-Run (2.5s)` continuous federated stepping loop with mutual-exclusion `isStepping` guard and auto-halt on budget/round limits; plus expandable all-13 UCI/LOINC clinical inputs with unit ranges and 3-tier clinical CAD risk stratification (`Low`, `Borderline`, `High`).
3. **Real-Time Clinical Threshold Precision (`/analytics`)**: Dynamic Youden's J optimal operating threshold snap button, real-time `Specificity`, `Precision (PPV)`, and `F1 Score`, plus live background sync.
4. **Live Governance Console & Tour (`/admin`)**: Real-time sync badge, one-click DP/strategy presets (`Strict DP`, `ABDM Balanced`, `Fast Sync`), explicit hyperparameter range validation before broadcast, and `<HowToRunButton />` container tour (`#approval-queue` → `#hyperparameters` → `#fleet-card` → `#security-policies` → `#consent-artifacts`).
5. **Minimal Precision Auth, Unified Brand & Legal Clarity (`/login`, `/`, `/cookies`)**: Unified **FedGuard** naming across every page, header, metadata, and JSON/CSV download; sharp role pills (`Doctor` | `Organization`) on `/login` without promotional bloat; live status heartbeat on `/`; December 2026 audit-ready copy on `/cookies`.

## Technical Context

**Language/Version**: JavaScript (ES2022), React 19, Next.js 16 App Router (`health-fednet/nextjs-frontend`)  
**Primary Dependencies**: `lucide-react`, Tailwind CSS v4, `@supabase/supabase-js`  
**Storage**: Supabase (`fl_runtime_state`, `audit_logs`, `hospital_nodes`) via `/api/fl/*`  
**Testing**: `npm run build` (`next build`) + runtime verification across all 6 App Router pages  
**Target Platform**: Desktop & mobile web (Vercel deployment)  
**Constraints**: Zero raw patient egress, preserve `requireOrgAuth` RBAC, keep `/login` clutter-free, suspend background polling when browser tab is hidden

## Constitution Check

1. **I. Zero Patient Data Egress**: PASS — All polling exchanges aggregate model telemetry only; CAD screening stays point-of-care in memory.
2. **II. Modular FL Architecture**: PASS — Extracts `useLiveSync` hook and `LiveSyncBadge` component instead of duplicating timers across 4 pages.
3. **III. Server-Side RBAC & Session Integrity**: PASS — Auto-Run only activates for `isOrg === true` and aborts cleanly on `401/403`.
4. **IV. Honest Privacy & Cryptographic Accounting**: PASS — Auto-Run halts strictly when `epsilon >= maxEpsilon`; displays honest Rényi DP values and SHA-256 checkpoint hashes.
5. **V. Clinical Clarity & Verification**: PASS — Surfaces all 13 LOINC clinical inputs, Youden's J ROC optimality, Sensitivity/Specificity/Precision/F1, and verified `next build`.

## Project Structure

```text
health-fednet/nextjs-frontend/
├── lib/
│   └── useLiveSync.js          # Shared visibility-aware polling + latency hook
├── components/
│   ├── LiveSyncBadge.js        # Shared real-time Sync status & Refresh control
│   └── ui/
│       └── AppShell.js         # Crisp unified branding + responsive topbar overflow safety
└── app/
    ├── layout.js               # Unified FedGuard metadata
    ├── page.js                 # Live sync heartbeat, consistent FedGuard footer/header, tabular KPIs
    ├── login/page.js           # Clean inline Doctor / Organization selector without clutter
    ├── dashboard/page.js       # Auto-Run live FL loop, 13-biomarker CAD screener, risk stratification, live sync strip
    ├── analytics/page.js       # Live sync, Optimal (Youden J) threshold preset, Specificity/PPV/F1 readouts
    ├── admin/page.js           # Live sync, presets, validation, anchored <HowToRunButton />, unified FedGuard exports
    └── cookies/page.js         # Unified FedGuard privacy & cookie notice
```
