# Feature Specification: Real-Time Precision Elevation Across All Pages

**Feature Branch**: `003-realtime-precision-elevation`  
**Created**: 2026-12-15  
**Status**: Approved  
**Input**: Elevate every FedGuard page (`/`, `/login`, `/dashboard`, `/analytics`, `/admin`, `/cookies`) to be more precise, cohesive, and engineered for real-time clinical and federated operational situations using Spec Kit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Real-Time Continuous Federated Monitoring & Sync (Priority: P1)

An operator or clinician opens `/dashboard`, `/analytics`, `/admin`, or `/` during an active federated session. Instead of stale once-on-mount snapshots, pages automatically synchronize with the live backend on a visibility-aware cadence, display real-time sync health (`Live` / `Synced HH:MM:SS` / `ms` latency), and provide an **Auto-Run (Live)** training stream in `/dashboard` that steps federated rounds continuously until paused, stopped, or privacy budget exhaustion.

**Why this priority**: A real-time monitoring system cannot rely on manual page reloads; operators need continuous visibility into round progression, node telemetry, privacy spend, and audit logs.

**Independent Test**: Open `/dashboard` as Organization, toggle **Auto-Run**, observe consecutive rounds increment live on charts/KPIs/logs with updated `Synced` timestamps, then pause or stop and confirm polling/streaming respects visibility and role bounds.

**Acceptance Scenarios**:

1. **Given** an Organization user on `/dashboard`, **When** they enable **Auto-Run**, **Then** the dashboard executes federated rounds at a 2.5-second cadence, updating accuracy, loss, node accuracy, privacy `ε`, and SHA-256 logs live while disabling conflicting manual step buttons (`isStepping` guard).
2. **Given** any user is on `/`, `/dashboard`, `/analytics`, or `/admin`, **When** the browser tab is active, **Then** a non-intrusive live status strip shows `Live Sync`, last synced wall-clock timestamp, API round-trip latency, and a manual `Sync` refresh trigger; when the browser tab becomes hidden, polling pauses cleanly.
3. **Given** `epsilon >= maxEpsilon` or `round >= totalRounds` or user clicks `Pause` / `Stop`, **When** Auto-Run is active, **Then** Auto-Run stops automatically without firing redundant error calls.

---

### User Story 2 - Clinical-Grade Inference & Threshold Decision Precision (Priority: P1)

A clinician uses `/dashboard` **Live Cardiac CAD Screener** and `/analytics` **ROC & Confusion Matrix** in real-time triage/validation. In `#training-card`, clinicians can enter either the 6 key vitals or expand **All 13 HL7/UCI Biomarkers** with clinical unit labels and reference ranges, receiving clear risk stratification (`Low <35%`, `Borderline 35–69%`, `High >=70%`). In `/analytics`, clinicians see real-time **Specificity**, **Precision (PPV)**, and **F1** alongside a one-click **Optimal (Youden J)** threshold preset derived from the live ROC curve.

**Why this priority**: Real-world clinical decision support requires full 13-biomarker access, clear unit reference limits, and statistically optimal threshold guidance rather than opaque raw decimals.

**Independent Test**: On `/dashboard`, expand all 13 biomarkers, run prediction on `CAD Row (#3)` and `Normal Row (#5)`, and verify stratified clinical badges render; on `/analytics`, click `Optimal (J-Stat)` and confirm threshold snaps to maximize `(TPR - FPR)` with updated confusion matrix & precision metrics.

**Acceptance Scenarios**:

1. **Given** a clinician opens the CAD Screener on `/dashboard`, **When** toggling `All 13 Biomarkers`, **Then** all 13 UCI/LOINC cardiac attributes render with valid bounds, reference units, and live risk stratification output tied to the current round.
2. **Given** a clinician opens `/analytics`, **When** inspecting the ROC card, **Then** real-time Sensitivity, Specificity, Precision, F1, and an interactive `Optimal (J)` preset button are immediately visible and reactive.

---

### User Story 3 - Cohesive Real-Time Governance, Minimal Auth & Consistent Branding (Priority: P2)

Every page presents unified **FedGuard** branding, tabular numeric precision (`tabular-nums`), validated parameter controls on `/admin` (presets + inline validation + interactive guided tour), ultra-clean role selection on `/login` without promotional clutter, and accurate compliance metadata on `/cookies`.

**Why this priority**: Inconsistent names (`HealthFedNet` vs `FedGuard`), outdated timestamps, and unguided admin/login controls undermine institutional credibility.

**Independent Test**: Visit `/`, `/login`, `/dashboard`, `/analytics`, `/admin`, and `/cookies`; confirm consistent `FedGuard` branding, `/login` remains minimal with crisp `Doctor` / `Organization` Sign-In switch, `/admin` validates hyperparameters + runs its guided tour, and zero console/build errors occur.

**Acceptance Scenarios**:

1. **Given** an unauthenticated user visits `/login`, **When** selecting `Doctor` or `Organization` in Sign In, **Then** credentials update clearly inside a clutter-free auth card with zero extra marketing panels.
2. **Given** an Organization admin visits `/admin`, **When** choosing a preset (`Strict DP`, `ABDM Balanced`, `Fast Sync`) or out-of-range LR/L2 value, **Then** validation prevents invalid broadcast and gives crisp toast confirmation, while `How to Run` steps through `#hyperparameters`, `#fleet-card`, `#security-policies`, and `#consent-artifacts`.

---

### Edge Cases

- What happens if an API mutation (`+1 Round`, `Auto-Run`, `Broadcast Config`) fails due to expired session (HTTP 401/403) or network drop? Auto-Run halts immediately, an inline diagnostic alert appears (`Session expired or Organization permission required`), and buttons recover cleanly.
- What happens when `document.hidden` switches to `true` during polling or Auto-Run? Background polling intervals suspend until the tab regains focus, then immediately run one fresh sync.
- What happens on mobile viewports in `AppShell`? Topbar actions wrap cleanly without horizontal page overflow, and numeric KPIs maintain alignment with `tabular-nums`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST unify visible page branding, titles, metadata, export filenames, and legal notices across `/`, `/login`, `/dashboard`, `/analytics`, `/admin`, `/cookies`, and `AppShell` under **FedGuard** (while keeping localStorage auth/cookie compatibility intact).
- **FR-002**: `/`, `/dashboard`, `/analytics`, and `/admin` MUST implement visibility-aware live polling with in-flight request deduplication (`inFlightRef`), displayed wall-clock `Synced HH:MM:SS` time, round-trip latency (`ms`), and manual `Sync` button.
- **FR-003**: `/dashboard` MUST include an `Auto-Run` toggle (`Start Live` / `Pause Live`) inside `#training-card` (`FL Controls`) with mutual-exclusion `isStepping` request lock and automatic halt on `round >= totalRounds`, `epsilon >= maxEpsilon`, `isStopped`, `isPaused`, or auth failure.
- **FR-004**: `/dashboard` CAD Screener MUST support both quick vitals and expandable all-13 LOINC/UCI clinical inputs (`UCI_CARDIAC_FEATURES`), clinical risk bands (`Low`, `Borderline`, `High`), and actionable guidance.
- **FR-005**: `/analytics` MUST display real-time `Specificity`, `Precision (PPV)`, and `F1 Score`, plus a dynamic `Optimal (J)` threshold preset calculated from the active ROC curve.
- **FR-006**: `/admin` MUST provide live telemetry sync status, DP/strategy presets, client-side range validation on hyperparameters (`lr`, `epochs`, `batchSize`, `epsilonBudget`, `l2Clip`), and an anchored `<HowToRunButton />` container tour.
- **FR-007**: `/login` MUST stay concise and uncluttered, elevating the role selector (`Doctor` vs `Organization`) into a clear inline control during Sign In with clear error/success alert contrast.
- **FR-008**: `/cookies` MUST reflect `FedGuard` identity, updated policy effective date (`15 December 2026`), and clean visual parity with `/` and `/login`.

### Key Entities

- **LiveSyncTelemetry**: `{ syncing, lastSyncedAt, latencyMs, autoPoll }` tracking fresh state synchronization across live console pages.
- **ClinicalStratification**: `{ level: 'low' | 'borderline' | 'high', label, recommendation }` derived from predicted CAD probability.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of live routes (`/`, `/dashboard`, `/analytics`, `/admin`) show real-time sync timestamp & latency and refresh cleanly when active without leaking intervals on unmount or hidden tabs.
- **SC-002**: 100% of user-visible headings, titles, and legal notices across all 6 App Router pages reflect unified `FedGuard` branding.
- **SC-003**: Clinicians can configure all 13 cardiac biomarkers in `/dashboard` and snap `/analytics` ROC threshold to Youden's J optimum in 1 click.
- **SC-004**: `npm run build` exits with code `0` and all routes compile cleanly.

## Assumptions

- `localStorage` keys `healthfednet_user` and `hfn_cookie_consent` and backend API endpoint paths (`/api/fl/*`, `/api/auth/session`) remain unchanged to preserve existing Supabase/session compatibility and existing cookies.
