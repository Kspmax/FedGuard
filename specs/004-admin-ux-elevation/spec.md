# Feature Specification: Admin Governance Console UX & Guided Run Elevation

**Feature Branch**: `004-admin-ux-elevation`  
**Created**: 2026-12-15  
**Status**: Approved  
**Input**: Add the interactive container-anchored How to Run guide to the Admin page, fix clipped KPI checkpoint display, replace intimidating jargon with plain-English presets/helpers, and expose complete Start/Pause/Stop/Reset controls directly for admins.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Full Admin Training Control & Interactive Step-by-Step Tour (Priority: P1)

An organization administrator opens `/admin` (`Consortium Governance Console`) and clicks **How to Run**. A spotlight walkthrough scrolls cleanly to each section (`#admin-quickrun`, `#hyperparameters`, `#fleet-card`, `#security-policies`, `#consent-artifacts`), anchors clear step cards **above** each container, explains how to start/pause/stop/reset federated rounds right from the Governance Command Bar, and finishes with post-run clinical validation/export guidance.

**Why this priority**: Admins landing on `/admin` currently see only a single `+ Run Round` button and miss Pause/Stop/Reset or clear guided instructions on configuring and running training safely.

**Independent Test**: Open `/admin`, click `How to Run`, step through every container card (`Next` / `Back`), and verify all 5 admin targets highlight cleanly with step cards positioned above them and functional post-run links to `/dashboard?tour=1` and `/analytics?tour=1`.

**Acceptance Scenarios**:

1. **Given** an admin is on `/admin`, **When** they click `How to Run`, **Then** the interactive `GuidedTour` spotlights `#admin-quickrun` first and renders Step 1 above it explaining `+1 Round`, `+5 Rounds`, `Pause`, `Stop`, and `Reset`.
2. **Given** the admin steps through `#hyperparameters`, `#fleet-card`, `#security-policies`, and `#consent-artifacts`, **When** reaching the final step, **Then** explicit post-run guidance shows how to export the Audit JSON, review clinical ROC thresholds (`/analytics?tour=1`), or screen patients (`/dashboard?tour=1`).

---

### User Story 2 - User-Friendly Plain-English Configuration & Zero Visual Clipping (Priority: P1)

Every control, metric tile, and form input on `/admin` communicates in plain, scannable language without overflowing containers. In particular, the `Model Checkpoint` KPI tile never clips its SHA-256 digest past card bounds, hyperparameter inputs display short 1-line explanations beneath them, presets carry plain labels (`Strict Privacy`, `Balanced (Recommended)`, `Fast Convergence`), and clicking sidebar `Node Approvals` always resolves to a rendered `#approval-queue` container even when 0 pending requests exist.

**Why this priority**: Clipped text (`sha256:37a02563...`) and unexplained ML math fields hurt usability and make `/admin` feel unpolished.

**Independent Test**: Inspect `/admin` KPI grid at both desktop and mobile widths to verify zero text overflow/clipping, verify plain-English helper captions appear under all 6 hyperparameter inputs, and verify `#approval-queue` scrolls cleanly from the sidebar even at 0 pending nodes.

**Acceptance Scenarios**:

1. **Given** `StatTile` receives a long cryptographic checkpoint digest, **When** rendered in the 4-column KPI grid, **Then** the hash displays cleanly truncated with `truncate tabular-nums` and zero clipping past the card edge.
2. **Given** `pendingNodes.length === 0`, **When** `/admin` renders or the user clicks `Node Approvals` in the sidebar, **Then** `#approval-queue` renders a clear verified empty-state card (`All participating centers verified · 0 pending requests`).

---

### Edge Cases

- What happens if an admin clicks `+1 Round`, `+5 Rounds`, `Pause`, `Stop`, or `Reset` rapidly? An `isSteppingRound` lock disables conflicting controls cleanly until the request resolves.
- What happens if an admin is viewing `/admin` without prior DB setup? Moving the technical `Schema` trigger to the status strip keeps the topbar clean without hiding schema tools.

## Requirements *(mandatory)*

- **FR-001**: `StatTile` MUST prevent text overflow on long values using `min-w-0` + `truncate tabular-nums` and support optional compact formatting for hashes.
- **FR-002**: `/admin` MUST include `<HowToRunButton />` in `topbarActions` wired to 5 container-anchored steps covering `#admin-quickrun`, `#hyperparameters`, `#fleet-card`, `#security-policies`, and `#consent-artifacts` (with post-run CTAs).
- **FR-003**: `/admin` MUST provide `+1 Round`, `+5 Rounds`, `Pause`/`Resume`, `Stop`, and `Reset` directly in `#admin-quickrun` with `isSteppingRound` lock and error feedback.
- **FR-004**: `/admin` `#hyperparameters` MUST display user-friendly preset descriptions and 1-line plain-English helper hints under every parameter input.
- **FR-005**: `/admin` `#approval-queue` MUST always render (showing verified consortium status when 0 pending requests exist) so sidebar navigation and tours never hit missing anchors.
- **FR-006**: `/admin` topbar MUST remain uncluttered (`How to Run`, `Nodes Status`, `Clinical Analytics`, `Export Audit`), relocating the technical `Schema` modal button cleanly into the compact system status bar.
- **FR-007**: `/admin` MUST support live hospital node ping probes (`ms` latency + state summary) alongside safe hyperparameter bounds enforcement (`0.0001 <= lr <= 0.1`, `1 <= epochs <= 10`, `8 <= batchSize <= 128`, `1.0 <= epsilonBudget <= 20.0`, `0.1 <= l2Clip <= 5.0`).

### Key Entities

- **AdminTrainingState**: `{ liveRound, livePaused, liveStopped, liveEpsilon, ckptHash, isSteppingRound }` synchronizing top-level governance controls with `/api/fl/training` and `/api/fl/checkpoint`.
- **GovernancePreset**: `{ label, hint, strategy, lr, epochs, batchSize, epsilonBudget, l2Clip }` mapping plain-English institutional profiles (`Strict Privacy`, `Balanced · Recommended`, `Fast Accuracy`) onto FL config.

## Success Criteria *(mandatory)*

- **SC-001**: Zero clipped text across all 4 `/admin` KPI cards at `1280px` and `375px` viewports.
- **SC-002**: 100% of `/admin` sidebar `#` anchors (`#approval-queue`, `#hyperparameters`, `#security-policies`) and tour targets (`#admin-quickrun`, `#hyperparameters`, `#fleet-card`, `#security-policies`, `#consent-artifacts`) resolve to mounted DOM elements.
- **SC-003**: `npm run build` exits with code `0` cleanly.

## Assumptions

- `requireOrgAuth` continues to authorize `/api/fl/training` and `/api/fl/config` mutations executed from `#admin-quickrun` and `#hyperparameters`.
- Administrators operate `/admin` from both desktop consoles and tablet breakpoints without horizontal overflow.
