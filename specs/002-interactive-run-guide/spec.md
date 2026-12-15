# Feature Specification: Interactive Step-by-Step Run Guide

**Feature Branch**: `002-interactive-run-guide`  
**Created**: 2026-12-15  
**Status**: Approved  
**Input**: Replace static How to Run modal with an interactive, spotlighted walkthrough that scrolls to each UI container, anchors step cards above the containers, explains how to run/pause/stop FL training, and shows what to do after a run.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Container-Anchored Dashboard Run Walkthrough (Priority: P1)

A first-time user or reviewer opens the **How to Run** trigger on the Training Monitor (`/dashboard`). Instead of a static centered popup, a dimmed backdrop spotlights the first relevant container on the page (`Training Control`), smoothly scrolls it into view, and positions a compact step card **above** that container with **Back**, **Next**, and **Skip / Close** controls. Stepping through moves the spotlight and step card smoothly from container to container (`Training Control` → `Hospital Node Fleet` → `Global Model Accuracy & Loss` → `Privacy Budget` → `Live Training Log`) so the user sees the exact controls to start, pause, stop, or reset federated rounds.

**Why this priority**: The user explicitly asked for a detailed step-by-step interactive walkthrough anchored directly above the UI containers so anyone can run a federated round without confusion.

**Independent Test**: Click `How to Run` on `/dashboard`, click `Next` across all dashboard steps, and verify each target card scrolls into view, displays an illuminated highlight frame, and renders its explanatory card above (or cleanly beside/below if near the viewport edge) without blocking navigation controls.

**Acceptance Scenarios**:

1. **Given** a user is on `/dashboard`, **When** they click `How to Run`, **Then** the backdrop dims non-target areas, spotlights `#training-card`, scrolls it cleanly into view, and places Step 1 directly above `#training-card`.
2. **Given** Step 1 (`Training Control`) is active while signed in as a Doctor (who sees the CAD Screener rather than FL Controls), **When** the step renders, **Then** it explicitly notes how to switch to Organization (`Sign In -> Quick fill: Organization`) to unlock `+1 Round`, `+5 Rounds`, `Pause`, `Stop`, and `Reset` while still showing where Training Control lives.
3. **Given** the user clicks `Next` or presses `ArrowRight`, **When** advancing between steps, **Then** the viewport smoothly scrolls to the next container (`#nodes-card`, `#accuracy-card`, `#privacy-card`, `#log-card`) and re-anchors the floating step card above it.
4. **Given** the user scrolls or resizes the window during an active step, **When** layout geometry updates, **Then** the spotlight cutout and step card position stay aligned with the active container.

---

### User Story 2 - Post-Run Clinical Actions Guide (Priority: P1)

At the end of the training walkthrough, dedicated **After the Run** steps guide the user on what to do once rounds finish: (1) run live CAD patient risk predictions in the **CAD Screener** (`#training-card` Screener tab), (2) jump to **Clinical Analytics** (`/analytics`) to inspect ROC operating thresholds, confusion matrix tradeoffs, and North/South hospital skew, and (3) **Export Report / Download `.pt` Checkpoint** from the topbar for compliance or offline inspection.

**Why this priority**: Knowing how to start training is incomplete without clearly guiding users on post-run clinical screening, fairness validation, and artifact export.

**Independent Test**: Step to the end of the `/dashboard` tour and verify the final step explicitly highlights post-run actions (`CAD Screener`, `Open Analytics Tour`, `Export Report / Checkpoint`) and transitions smoothly into `/analytics?tour=1` when clicked.

**Acceptance Scenarios**:

1. **Given** the user reaches the post-run step on `/dashboard`, **When** viewing the step card, **Then** they see clear numbered next actions covering CAD screening, analytics/fairness validation, and JSON/`.pt` export, plus a button to launch the `/analytics?tour=1` walkthrough directly.
2. **Given** the user visits `/analytics` and clicks `How to Run` (or arrives via `?tour=1`), **When** the tour starts, **Then** it steps above `#convergence-benchmark`, `#roc-auc`, `#clinical-matrix`, and `#data-skew`, concluding with exporting the clinical validation JSON report.

---

### User Story 3 - Seamless Launch from Home Overview (Priority: P2)

From the landing page (`/`), clicking `How to Run` starts an entry tour anchored to the consortium hero/protocol strip (`#hero-heading`) and consortium telemetry (`#network-heading`), then offers a one-click action to open `/dashboard?tour=1` and auto-start the live Training Monitor walkthrough.

**Why this priority**: Users frequently enter through `/` and click `How to Run` before entering the dashboard; giving them a visual orientation plus immediate handoff into `/dashboard?tour=1` removes friction.

**Independent Test**: Click `How to Run` on `/`, step from hero protocol to telemetry, and click `Start Dashboard Tour` to land on `/dashboard?tour=1` with Step 1 active above `#training-card`.

**Acceptance Scenarios**:

1. **Given** a user is on `/`, **When** they click `How to Run`, **Then** the tour highlights `#hero-heading`, steps to `#network-heading`, and offers `Continue to Live Monitor →` pointing to `/dashboard?tour=1`.

---

### Edge Cases

- What happens if a target container is near the very top edge of the viewport where placing the card above it would clip off-screen? The card smoothly repositions directly below the container so all buttons remain clickable.
- What happens on narrow mobile viewports (`< 640px`)? The step card constrains its width to `calc(100vw - 24px)` and clamps horizontal coordinates inside the viewport with `12px` padding.
- What happens if a target element ID is temporarily absent from the DOM? The tour skips missing targets or gracefully closes without throwing runtime errors.
- What happens when the user presses `Escape` or clicks the backdrop outside the card? The tour exits cleanly and restores normal page scrolling/interaction.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST replace the static centered `How to Run` dialog with an interactive container-anchored spotlight walkthrough (`GuidedTour`).
- **FR-002**: System MUST smoothly scroll each active step's target container into viewport visibility and compute live bounding-box coordinates for both the spotlight frame and floating step card.
- **FR-003**: System MUST position each step card directly **above** its highlighted container whenever sufficient space exists above it, falling back below only when top clearance is insufficient, and clamp horizontal coordinates inside viewport margins.
- **FR-004**: System MUST update spotlight and step card positions synchronously on window `resize` and `scroll`.
- **FR-005**: System MUST support step navigation (`Back`, `Next`, step counter `Step X of Y`, dot indicators, `Skip` / `Close`, plus `ArrowLeft`, `ArrowRight`, and `Escape` keyboard shortcuts).
- **FR-006**: Dashboard tour steps MUST explain how to run, pause, stop, and reset FL training (`#training-card`), inspect/quarantine hospital nodes (`#nodes-card`), verify convergence (`#accuracy-card`), monitor DP budget (`#privacy-card`), verify hash-chained logs (`#log-card`), and perform **After the Run** actions (CAD risk screening, `/analytics` ROC & fairness validation, JSON/`.pt` export).
- **FR-007**: System MUST preserve role awareness on `#training-card`, clearly telling Doctor-role viewers how to switch to Organization (`Sign In` → `Quick fill: Organization`) if FL round controls are hidden.
- **FR-008**: `/analytics` MUST expose `How to Run` in its topbar and support `?tour=1` auto-start across `#convergence-benchmark`, `#roc-auc`, `#clinical-matrix`, `#data-skew`, and post-validation export.
- **FR-009**: `/` MUST connect `How to Run` to an interactive overview walkthrough (`#hero-heading` → `#network-heading`) with a direct handoff CTA to `/dashboard?tour=1`.

### Key Entities

- **TourStep**: `{ id, targetId, title, badge, description, tip, actions }` defining a target DOM element ID, concise instructions, role-specific tip, and optional quick CTA (`href` or `onClick`).
- **TourRect**: `{ top, left, width, height }` computed from `Element.getBoundingClientRect()` to position the dimmed overlay cutout and anchored step popover.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Opening `How to Run` on `/`, `/dashboard`, or `/analytics` anchors the first step card cleanly above (or below if at top edge) its highlighted container within 300ms with zero static centered modal usage remaining.
- **SC-002**: 100% of step target IDs (`#hero-section`, `#network-section`, `#training-card`, `#nodes-card`, `#accuracy-card`, `#privacy-card`, `#log-card`, `#export-actions`, `#convergence-benchmark`, `#roc-auc`, `#clinical-matrix`, `#data-skew`, `#analytics-export-btn`) resolve to rendered elements on their respective pages.
- **SC-003**: Users can reach the **After the Run** guidance in ≤ 6 clicks on `/dashboard` and transition directly into `/analytics?tour=1`.
- **SC-004**: Production Next.js build (`npm run build`) completes with exit code `0` and zero TypeScript/lint/bundling errors.

## Assumptions

- Existing auth session mechanism (`/api/auth/session`, `/login`) and role gating (`isOrg`) remain unchanged and dictate whether FL Controls or CAD Screener renders initially inside `#training-card`.
- Recharts charts inside `#accuracy-card`, `#roc-auc`, and `#convergence-benchmark` render reliably inside their wrapper containers whose outer IDs remain stable.
