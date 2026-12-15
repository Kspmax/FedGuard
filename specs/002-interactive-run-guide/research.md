# Phase 0 Research: Container-Anchored Guided Walkthrough

## Decisions

### 1. Portal Overlay + 4-Panel Dimmer vs SVG Mask vs Box-Shadow Spotlight
- **Chosen**: Fixed full-viewport backdrop rendered via React `createPortal(..., document.body)` with an illuminated spotlight frame positioned over `target.getBoundingClientRect()` using a huge `box-shadow: 0 0 0 9999px rgba(9, 9, 11, 0.58)` (or 4 surrounding scrim rects) plus an emerald/primary focus ring.
- **Rationale**: Rendering via `createPortal` escapes `<header sticky>` and `AppShell` stacking contexts cleanly. A spotlight ring with outer `box-shadow` leaves the highlighted card sharp and unobstructed (no blur over the container the user needs to read/use), allows rounded corners matching `rounded-xl`, and tracks scroll/resize with `getBoundingClientRect()`.

### 2. Positioning the Step Card Above the Container
- **User Requirement**: "moving to the containers and making step above them"
- **Chosen Placement Algorithm**:
  1. Smoothly call `el.scrollIntoView({ behavior: 'smooth', block: 'center' })` when a step becomes active.
  2. Re-measure `rect = el.getBoundingClientRect()` and tooltip dimensions (`cardRef.current?.getBoundingClientRect()`) over `requestAnimationFrame` + scroll/resize listeners (`window.addEventListener('scroll', update, true)` + `resize`).
  3. **Preferred Placement (Above)**: Place card bottom at `rect.top - 14px` (with a small downward pointer triangle aligned horizontally toward the container center), as long as `rect.top - 14 - cardHeight >= 12px`.
  4. **Viewport Scroll/Fallback Rule**: If `rect.top` initially has `< cardHeight + 24px` clearance above it (for tall containers near top of page), first scroll the container down slightly (`block: 'center'` helps; if target is taller than half the viewport, scroll so `rect.top` sits around `cardHeight + 32px`), and if top clearance is still `< cardHeight + 16px` (e.g. fixed topbar/export button at `top: 12px`), cleanly flip below (`rect.bottom + 14px`) with an upward pointer so the step card is never clipped off-screen.
  5. **Horizontal Clamp**: Center card horizontally with target (`rect.left + rect.width / 2 - cardWidth / 2`), clamped to `[12, window.innerWidth - cardWidth - 12]`.

### 3. Next.js `?tour=1` Cross-Page Continuation & Suspense Safety
- **Note for Next.js 16 Static/Dynamic Rendering**: Calling `useSearchParams()` in Next.js App Router requires either wrapping the inner component in `<Suspense>` or reading `window.location.search` inside `useEffect` on mount.
- **Chosen**: Read `new URLSearchParams(window.location.search).get('tour') === '1'` inside a client `useEffect` (and strip `?tour=1` via `window.history.replaceState` after starting or closing, or keep clean). This avoids Next.js `useSearchParams() should be wrapped in a suspense boundary` build failures with zero extra wrapper boilerplate!

### 4. Covering "What We Do After the Run"
- Users need both **during-run** controls (`+1 Round`, `+5 Rounds`, `Pause`, `Stop`, `Reset` in `#training-card`) AND clear **after-run** workflows:
  1. **Run Clinical CAD Prediction (`#training-card` Screener tab)**: Test the newly trained weights immediately on patient biomarkers (or preset Normal #5 / CAD #3 cohort rows).
  2. **Validate Thresholds & Hospital Equity (`/analytics?tour=1`)**: Inspect ROC operating sensitivity vs false-positive tradeoffs and North vs South Indian hospital parity.
  3. **Export Compliance Report / Checkpoint (`#export-actions`)**: Download tamper-evident telemetry JSON or trained PyTorch `.pt` checkpoint weights (for Org).
