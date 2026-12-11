# HealthFedNet – Privacy-Preserving Federated Learning Platform

HealthFedNet enables hospitals to collaboratively train shared healthcare AI models without exchanging or centralizing raw patient electronic health records. Built with **Flower**, **PyTorch**, **Opacus (Differential Privacy)**, **TenSEAL (CKKS Homomorphic Encryption)**, and Next.js.

Designed with the **DPDP Act 2023** and **Rules 2025** in mind.

---

## Key Architectural Pillars

1. **Decentralized Hospital Enclaves**: Patient electronic health records never leave hospital boundaries. Only gradient updates ($\Delta W$) are transmitted.
2. **Differential Privacy**: Enforced via Opacus Rényi Differential Privacy (RDP). Each training round debits against a strict epsilon budget ($\epsilon \le 4.0$).
3. **Homomorphic Encryption**: Encrypted model aggregation using TenSEAL CKKS ensures the aggregator computes weighted sums over ciphertext without ever viewing raw weights.
4. **Adaptive Node Weighting**: Compensates for non-IID patient cohort distributions across hospitals using Dirichlet partitioning ($\alpha = 0.5$) and data quality weighting.
5. **Immutable Audit Trail**: Forward SHA-256 cryptographic hash chains record all federation events, ethics approvals, and model releases.
6. **Strict Governance & Separation of Duties**: Role-based access control (FA, DPO, NO, CR, AU). Run proposers cannot approve their own training clearance.

---

## Web Application Pages & Routes

### Public Pages
- **Home / Landing Page** (`/`): Architectural overview, feature cards, workflow pipeline, and technology stack.
- **ILPD Dataset Exploration** (`/dataset`): Clinical feature dictionary, cohort statistics (N=583), Dirichlet non-IID hospital partition charts, and anonymized sample browser.
- **Privacy Policy** (`/privacy`): Data minimization disclosure aligned with DPDP Act 2023 / Rules 2025.
- **Cookie Policy** (`/cookies`): Strict inventory of Supabase session tokens and theme preferences.
- **Authentication & MFA** (`/auth/login`): Role selection, credential sign-in, and TOTP authenticator prompt.
- **Password Reset** (`/auth/reset`): Security-hardened reset workflow.

### Protected Governance & App Pages
- **Dashboard** (`/dashboard`): Real-time federation overview, node quorum, accuracy/loss convergence curves, and epsilon budget gauge.
- **Hospital Nodes** (`/nodes`): Enclave status (Tata Memorial, AIIMS Delhi, Apollo Chennai, Fortis Gurugram), mTLS v1.3 cert fingerprints, and heartbeat broadcaster.
- **Federation Runs** (`/runs`): Proposed, active, and completed federated training runs with purpose validation and DPO approval gate.
- **Run Details** (`/runs/[id]`): Round-by-round convergence charts, enclave contribution weights, and block hash chain verification.
- **Audit Log** (`/audit`): Tamper-evident forward hash chain inspector with interactive SHA-256 integrity check and JSON export.
- **My Account** (`/account`): TOTP MFA enrolment, hospital enclave public keys, and session timeout controls.

---

## Quickstart & Local Development

### Prerequisites
- Node.js 18+ / 20+
- npm

### Installation & Run

```bash
cd nextjs-frontend
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```
