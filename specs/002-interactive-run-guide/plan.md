# Implementation Plan: Interactive Step-by-Step Run Guide

**Branch**: `002-interactive-run-guide` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the static centered `HowToRunModal` popup with an interactive, container-anchored spotlight walkthrough (`GuidedTour`) exported alongside `HowToRunButton` in `health-fednet/nextjs-frontend/components/HowToRunModal.js`. When triggered (or auto-started via `?tour=1` / custom tour events), `GuidedTour` smoothly scrolls to each active UI container, spotlights it through a viewport-aware dimmed overlay cutout, and anchors a floating step card directly **above** the target container (falling back below only when top viewport clearance is insufficient). Coverage spans:
1. **`/` (Landing Page)**: Overview hero (`#hero-section`) and Live Consortium Telemetry (`#network-section`), with direct handoff to `/dashboard?tour=1`.
2. **`/dashboard` (Training Monitor)**: Step-by-step execution across `#training-card` (`+1`/`+5 Rounds`, `Pause`, `Stop`, `Reset`, plus Doctor role-switch hint), `#nodes-card`, `#accuracy-card`, `#privacy-card`, `#log-card`, and explicit **After the Run** actions (`CAD Screener`, `/analytics?tour=1`, and `#export-actions` JSON/`.pt` download).
3. **`/analytics` (Clinical Validation)**: Step-by-step post-run interpretation across `#convergence-benchmark`, `#roc-auc`, `#clinical-matrix`, `#data-skew`, and `#analytics-export-btn`.

## Technical Context

**Language/Version**: JavaScript (ES2022) + React 19 + Next.js 16 (`nextjs-frontend`)  
**Primary Dependencies**: `lucide-react`, Tailwind CSS v4, `next/navigation` (`useRouter`, `useSearchParams`), existing `ui/Button`, `ui/Badge`  
**Storage**: N/A (ephemeral client state; URL query `?tour=1` triggers cross-page continuation)  
**Testing**: Production `next build` (`npm run build`) + target selector verification across `/`, `/dashboard`, and `/analytics`  
**Target Platform**: Modern desktop & mobile browsers (deployed on Vercel `healthfednet-india.vercel.app`)  
**Project Type**: Web frontend (`health-fednet/nextjs-frontend`)  
**Performance Goals**: Viewport scroll + bounding-box recalculation stays `< 16ms/frame` using `requestAnimationFrame` / ResizeObserver & passive scroll listeners  
**Constraints**: Must never obscure the spotlighted container, must fall back below only if insufficient space above (`top < cardHeight + gap`), must constrain horizontal bounds inside viewport on mobile (`padding: 12px`), must not leak or bypass Org RBAC  
**Scale/Scope**: 1 shared interactive tour component + 3 Next.js App Router pages (`app/page.js`, `app/dashboard/page.js`, `app/analytics/page.js`)

## Constitution Check

*GATE: Must pass before Phase 0 research and after Phase 1 design.*

1. **I. Zero Patient Data Egress**: PASS — Tour operates solely on DOM container geometry and UI guidance; zero patient rows touched or transmitted.
2. **II. Modular FL Architecture**: PASS — Isolates tour rendering, geometry tracking, and default step definitions inside `components/HowToRunModal.js` (and keeps page files clean by passing or configuring route step arrays cleanly).
3. **III. Server-Side RBAC & Session Integrity**: PASS — Does not bypass `requireOrgAuth`; instead detects `isOrg` on `/dashboard` so Doctor viewers see an explicit step note explaining how to sign in as Organization (`Quick fill: Organization`) while still walking through Screener, Analytics, and Export.
4. **IV. Honest Privacy & Cryptographic Accounting**: PASS — Step descriptions explain authentic RDP `(ε, δ)` consumption, hash-chained audit verification, and held-out evaluation behavior.
5. **V. Clinical Clarity & Verification**: PASS — Directly serves post-run clinical clarity (CAD screening, ROC sensitivity/specificity tradeoffs, North/South fairness skew, and report export).

## Project Structure

### Documentation (this feature)

```text
specs/002-interactive-run-guide/
├── spec.md              # Feature specification
├── plan.md              # This implementation plan
├── research.md          # Phase 0 positioning & cross-page handoff decisions
├── quickstart.md        # Phase 1 test & verification guide
├── checklists/
│   └── requirements.md  # Validated spec checklist
└── tasks.md             # Dependency-ordered implementation tasks (/speckit-tasks)
```

### Source Code (affected paths)

```text
health-fednet/nextjs-frontend/
├── components/
│   └── HowToRunModal.js     # GuidedTour spotlight + popover anchored above target containers + HowToRunButton
├── app/
│   ├── page.js              # Anchor IDs (#hero-section, #network-section) + Home tour steps -> /dashboard?tour=1
│   ├── dashboard/
│   │   └── page.js          # ?tour=1 auto-start + Role-aware training run & "After the Run" steps + #export-actions
│   └── analytics/
│       └── page.js          # HowToRunButton in topbar + ?tour=1 auto-start + validation/export tour steps
```

**Structure Decision**: Keeping `HowToRunButton` exported from `components/HowToRunModal.js` preserves existing import paths while upgrading its implementation to a full portal-rendered `GuidedTour` component (`createPortal(..., document.body)`) so backdrop dimming and fixed coordinates work cleanly regardless of parent `overflow-hidden` or sticky topbar stacking contexts.

## Complexity Tracking

No constitution violations; minimal single-component + 3-page declarative step configuration.
