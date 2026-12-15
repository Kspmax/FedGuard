# FedGuard Constitution

## Core Principles

### I. Zero Patient Data Egress (NON-NEGOTIABLE)
All patient electronic health records and clinical biomarkers MUST remain strictly on-premise inside each hospital enclave. Only clipped, differentially private model updates and aggregate sufficient statistics may cross institutional boundaries, aligned with India's Digital Personal Data Protection (DPDP) Act 2023 and ABDM Health Facility Registry (HFR) zero-PII standards.

### II. Modular Federated Architecture
The federated learning engine MUST maintain clean separation of concerns across `config` (registry & defaults), `core` (coordinator, hospital edge clients, FedAvg/FedProx/SCAFFOLD aggregation), `models` (clinical classifiers & evaluation), `privacy` (DP-SGD clipping, Rényi DP accounting, CKKS encryption), `security` (Byzantine norm filtering, SHA-256 gradient commitments, hash-chained audit logs), `fairness` (inter-hospital & regional parity), `monitoring` (round telemetry & privacy budget burn), and `data` (HL7 FHIR R4 ingestion).

### III. Server-Side RBAC & Session Integrity
All privileged consortium mutations (`/api/fl/training`, `/api/fl/config`, `/api/fl/nodes/[id]/quarantine`, `/api/fl/consent/[id]`) MUST enforce server-side authentication and Organization role authorization via verified Supabase JWTs or signed `httpOnly` session cookies. Doctor roles MUST remain strictly isolated from parameter mutation and admin governance routes.

### IV. Honest Privacy & Cryptographic Accounting
Privacy budgets MUST use subsampled Gaussian Rényi Differential Privacy (RDP) composition tied to actual batch sizes, epoch counts, sample sizes, and noise multipliers. Cryptographic claims in UI and exported checkpoints MUST accurately distinguish SHA-256 norm commitments from zk-SNARKs and Node plaintext fallback aggregation from Python TenSEAL CKKS encryption.

### V. Clinical Clarity & Verification
Every user-facing page (`/`, `/login`, `/dashboard`, `/analytics`, `/admin`) MUST prioritize clear clinical outcomes, responsive layouts, and plain-language explanations without redundant banners or placeholder metrics. All releases MUST pass a clean `next build` verification and end-to-end FL round validation before pushing to `main`.

## Regulatory & Stack Constraints

- **Target Standards**: ABDM HFR/HPR alignment, HL7 FHIR R4 (`Observation`, `DiagnosticReport`, `Condition`), SNOMED-CT/LOINC/ICD-10 coding, DPDP Act 2023.
- **Frontend & Serverless Runtime**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Supabase Auth & PostgreSQL persistence (`fl_runtime_state`).
- **Optional Python Control Plane**: FastAPI, PyTorch, Flower (`flwr`), Opacus, TenSEAL.

## Development Workflow

- Feature specifications live under `specs/<NNN-feature-name>/spec.md` using GitHub Spec Kit (`/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`).
- Production deployments target Vercel (`healthfednet-india`) auto-deployed from `Kspmax/FedGuard` (`main`).

## Governance

This Constitution supersedes ad-hoc design choices. Amendments require updating `.specify/memory/constitution.md` with an incremented semantic version and verifying alignment across active specs and source code via `/speckit-analyze` or `/speckit-converge`.

**Version**: 1.0.0 | **Ratified**: 2026-12-15 | **Last Amended**: 2026-12-15
