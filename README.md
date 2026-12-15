# FedGuard — Privacy-Preserving Federated Cardiac AI

**FedGuard** (HealthFedNet India) enables four Indian cardiac hospitals (**AIIMS New Delhi**, **Apollo Hospitals Chennai**, **Narayana Health Bengaluru**, and **Medanta Gurugram**; 920 total cardiac records) to collaboratively train a Coronary Artery Disease (CAD) prediction model without sharing raw patient data.

- **Live Web App:** https://healthfednet-india.vercel.app

---

## How to Run Locally (2 Steps, No Python Required)

**Prerequisites:** Node.js 18+ and npm.

### 1. Install Dependencies (first time only)
From the repository root (`FedGuard/`):
```bash
npm run install:frontend
```

### 2. Start the App
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

### 3. Stop the App
Press **`Ctrl + C`** in the terminal where `npm run dev` is running.

*(For a local production build: run `npm run build` then `npm run start`.)*

---

## How to Start, Pause, Stop & Reset FL Training in the UI

By default, the app boots with **5 pre-trained rounds** (`80%` accuracy, `0.855` AUROC) so charts and predictions work immediately.

1. Open **`/login`** (or click **Sign In**).
2. Click **`Quick fill: Organization`** at the bottom of the card, then click **Sign In**.
   - *Note:* Signing in as **Doctor** shows the clinical **CAD Screener** and hides FL training controls by design (role separation).
3. Go to **`/dashboard`** (under **Training Control → FL Controls**) or **`/admin`**:
   - **`+1 Round` / `+5 Rounds`**: Run new federated training rounds across the 4 hospitals.
   - **`Pause` / `Resume`**: Pause or resume federated round execution.
   - **`Stop`**: Halt training manually (`Reset to Round 0` clears and restarts).
   - **`Reset to Round 0`**: Reset weights, epsilon budget, and round counter back to Round 0.

---

## Optional: Run the Python FastAPI + Flower Backend

The Next.js app includes a built-in Node FL engine so it runs standalone out of the box. If you also want to run the modular Python backend (`PyTorch`, `Flower`, `Opacus`, `TenSEAL CKKS`):

```bash
cd health-fednet
pip install -r backend/requirements.txt
uvicorn backend.api.main:app --reload --port 8000
```

- Set `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000` in `health-fednet/nextjs-frontend/.env.local` so Next.js routes proxy to FastAPI.
- **Stop FastAPI:** Press **`Ctrl + C`** in that terminal.
- **Run Python verification test:**
  ```bash
  cd health-fednet
  python -m backend.tests.verify_fl_pipeline
  ```

---

## Optional: Supabase Database Persistence

To persist FL training state (`fl_runtime_state`), hospital nodes, and audit logs across serverless restarts:
1. Run `health-fednet/nextjs-frontend/supabase_schema.sql` in your Supabase SQL Editor.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `health-fednet/nextjs-frontend/.env.local` (or Vercel Environment Variables).

---

## Project Structure

```text
├── package.json                       # Root script runner (dev, build, start)
└── health-fednet/
    ├── data/cardiac/                  # 4 cardiac cohorts (920 total records)
    ├── backend/                       # Modular Python FL control plane (FastAPI)
    │   ├── config/                    # Consortium & ABDM HFR node settings
    │   ├── core/                      # Coordinator, edge client, FedAvg/FedProx/SCAFFOLD
    │   ├── privacy/                   # DP-SGD clipping, RDP accountant, TenSEAL CKKS
    │   ├── security/                  # Byzantine filter, SHA-256 commitments & audit chain
    │   ├── fairness/                  # Regional parity & inter-hospital equity metrics
    │   ├── monitoring/                # Convergence & privacy budget telemetry
    │   ├── data/                      # HL7 FHIR R4 & cohort loader
    │   └── api/                       # FastAPI REST endpoints
    └── nextjs-frontend/               # Next.js 16 web portal & serverless FL API
```
