# Feature Specification: FedGuard Multi-Hospital Cardiac FL Platform

**Feature Branch**: `main`

**Created**: 2026-12-15

**Status**: Active Baseline

**Input**: User description: "Install GitHub Spec Kit and establish baseline specification for the FedGuard privacy-preserving federated cardiac AI platform."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Explore Live Federated Cardiac Analytics Without Login (Priority: P1)

Any visitor, clinical evaluator, or researcher can open the landing page (`/`) and interactive analytics (`/analytics`) to inspect the pre-trained Round 5 federated CAD model, explore round-by-round convergence vs. isolated single-hospital baselines, scrub ROC operating thresholds, and inspect regional fairness parity across North and South India.

**Why this priority**: Evaluators and doctors need immediate proof that collaborative federated learning improves CAD diagnostic performance without moving patient data.

**Independent Test**: Load `/` and `/analytics` without signing in; verify Round 5 metrics (`~80%` accuracy, `~0.855` AUROC, `~0.893` parity), hover over convergence points, and slide the ROC threshold between `0.35` and `0.70` to confirm confusion matrix updates.

**Acceptance Scenarios**:

1. **Given** a fresh server boot, **When** a user visits `/`, **Then** the landing page displays the pre-warmed Round 5 model snapshot, 4 Indian HFR hospitals, and plain-language clinical explanations.
2. **Given** a user is on `/analytics`, **When** they hover the convergence chart or select a threshold preset (`0.35`, `0.50`, `0.70`), **Then** exact per-round values, sensitivity, precision, FPR, and confusion matrix counts update immediately.

---

### User Story 2 - Doctor Clinical Screening & Monitoring (Priority: P2)

A Doctor signs in on `/login` and is routed to `/dashboard` to screen de-identified 13-feature cardiac profiles against the active global model, filter live hospital nodes, and inspect audit logs without gaining access to consortium hyperparameters or `/admin`.

**Why this priority**: Enforces clinical usability and strict role separation between bedside physicians and consortium administrators.

**Independent Test**: Sign in via `/login` using Doctor credentials; verify `/dashboard` shows the Live Cardiac CAD Screener, `/api/fl/predict` returns CAD risk probability, and navigating to `/admin` redirects back to `/dashboard`.

**Acceptance Scenarios**:

1. **Given** an authenticated Doctor session, **When** the doctor loads a patient profile and clicks `Run CAD Prediction`, **Then** the global model returns CAD vs. Normal probabilities and a risk classification.
2. **Given** an authenticated Doctor session, **When** they attempt to open `/admin` or call `POST /api/fl/training`, **Then** `/admin` redirects to `/dashboard` and `/api/fl/training` returns HTTP `403`.

---

### User Story 3 - Organization Governance & Training Orchestration (Priority: P3)

A Healthcare Organization administrator signs in on `/login` and accesses `/dashboard` (`FL Controls`) and `/admin` to advance training rounds (`+1` / `+5`), pause/stop/reset training, tune hyperparameters (`FedAvg`, `FedProx`, `SCAFFOLD`, LR, L2 clip, DP budget), quarantine outlier nodes, and toggle DPDP Act 2023 institutional consent artifacts.

**Why this priority**: Enables full lifecycle governance of federated training rounds, privacy budgets, and security policies.

**Independent Test**: Sign in via `/login` using Organization credentials; trigger `+1 Round` on `/dashboard` or `/admin`, toggle node quarantine/consent, and verify hash-chained audit logs and Supabase persistence update.

**Acceptance Scenarios**:

1. **Given** an authenticated Organization session, **When** the admin triggers `+1 Round`, **Then** the round increments, RDP `ε` updates, fairness parity recalculates, and a new SHA-256 hash-chained log entry is appended.
2. **Given** an unauthenticated request to `POST /api/fl/config`, **When** no valid Supabase JWT or signed `hfn_session` cookie is present, **Then** the API returns HTTP `401`.

---

### Edge Cases

- What happens when the Rényi DP privacy budget (`ε`) reaches `epsilonBudget`? Training automatically pauses (`budget_exhausted`) and refuses additional rounds until budget is increased or the federation is reset.
- What happens when a hospital node's consent artifact is revoked or its state is `quarantined`? That node is excluded from subsequent local training and FedAvg/FedProx/SCAFFOLD aggregation.
- What happens on Vercel serverless cold start? `getHydratedFlCoordinator()` checks Supabase `fl_runtime_state` and restores persisted weights, round, epsilon, and logs if available, falling back cleanly to the Round 5 baseline otherwise.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST load the 4 cardiac cohorts (`cleveland.data`, `hungarian.data`, `switzerland.data`, `va.data`, `920` records) mapped onto `aiims-delhi`, `apollo-chennai`, `narayana-blr`, and `medanta-gurugram` with deterministic `80/20` splits (`735` train / `185` test).
- **FR-002**: System MUST compute Round-0 feature standardization (`means`, `stds`) from per-hospital sufficient statistics (`count`, `sum`, `sumSq`) without sharing raw patient records.
- **FR-003**: System MUST track cumulative privacy spend using subsampled Gaussian Rényi DP composition (`computeCumulativeRdpEpsilon`) and enforce `epsilonBudget` caps.
- **FR-004**: System MUST evaluate inter-hospital and regional fairness (`accuracyParityRatio`, `maxAccuracyGap`, `sensitivityGap`) across Indian regions after each round.
- **FR-005**: System MUST protect all FL mutation endpoints (`training`, `config`, `quarantine`, `consent`) with server-side `requireOrgAuth` verification.
- **FR-006**: System MUST maintain an append-only SHA-256 hash-chained audit log for every round, config change, quarantine toggle, and consent revocation.
- **FR-007**: System MUST expose real-time CAD risk inference (`POST /api/fl/predict`) accepting 13 standardized cardiac features against the active global round weights without persisting patient inputs.
- **FR-008**: System MUST expose dynamic clinical validation telemetry (`GET /api/fl/analytics`) computing threshold-specific confusion matrices, ROC curve points, sensitivity, specificity, macro-F1, and regional hospital cohort distributions.
- **FR-009**: System MUST persist runtime weights, round history, audit logs, and node states to Supabase (`fl_runtime_state`, `audit_logs`, `hospital_nodes`) with deterministic fallback to the local coordinator baseline when Supabase is unprovisioned.

### Key Entities

- **HospitalNode**: Institutional edge center (`id`, `hfrId`, `name`, `location`, `region`, `samples`, `acc`, `sensitivity`, `state`, `consentActive`, `zkProof`).
- **FederationState**: Global model checkpoint (`round`, `globalWeights`, `accuracyHistory`, `lossHistory`, `epsilon`, `fairness`, `monitoring`, `auditLogs`).
- **ConsentArtifact**: Cohort-level DPDP Act 2023 institutional permission (`id`, `nodeId`, `fhirResources`, `revoked`, `artifactHash`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Initial boot reaches Round 5 baseline with `>= 78%` held-out accuracy and `>= 0.85` AUROC across `185` unseen test patients.
- **SC-002**: Regional accuracy parity ratio across active centers remains `>= 0.85` after federated convergence.
- **SC-003**: `100%` of unauthenticated or Doctor-role mutation calls to `/api/fl/training`, `/api/fl/config`, `/api/fl/consent/[id]`, and `/api/fl/nodes/[id]/quarantine` are rejected (`401`/`403`).
- **SC-004**: Production Next.js build (`next build`) compiles all static and dynamic routes with zero errors.

## Assumptions

- Node.js serverless execution on Vercel uses the built-in `flEngine.js` when `NEXT_PUBLIC_BACKEND_URL` is not configured for a separate Python FastAPI host.
- Supabase `fl_runtime_state` table is provisioned via `health-fednet/nextjs-frontend/supabase_schema.sql` for cross-invocation persistence.
