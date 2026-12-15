# Quickstart & Verification Guide: Interactive Run Guide

## Local Development Run
1. Install dependencies once:
   ```powershell
   npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" install
   ```
2. Start Next.js dev server:
   ```powershell
   npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run dev
   ```
3. Build verification (mandatory before commit):
   ```powershell
   npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build
   ```

## Manual Walkthrough Verification Checklist
1. **Home (`/`)**: Click `How to Run` -> Step 1 anchors above `#hero-section`, Step 2 anchors above `#network-section` with button `Open Dashboard Tour →` linking to `/dashboard?tour=1`.
2. **Monitor (`/dashboard?tour=1`)**:
   - Step 1 anchors above `#training-card` and explains Start (`+1`/`+5 Rounds`), `Pause`, `Stop`, `Reset` (and prompts Doctor viewers how to sign in as Organization if needed).
   - Step 2 anchors above `#nodes-card` (Hospital Node Fleet + quarantine/inspector).
   - Step 3 anchors above `#accuracy-card` (Live Accuracy & Loss convergence).
   - Step 4 anchors above `#privacy-card` (DPDP Act 2023 `ε` budget).
   - Step 5 anchors above `#log-card` (Hash-chained audit log filters).
   - Step 6 (**After the Run — Step 1: Screen Patients**) anchors above `#training-card` explaining Live CAD Prediction.
   - Step 7 (**After the Run — Step 2: Export & Validate**) highlights `#export-actions` and provides a one-click `Start Analytics Tour →` button (`/analytics?tour=1`).
3. **Analytics (`/analytics?tour=1`)**:
   - Steps across `#convergence-benchmark`, `#roc-auc`, `#clinical-matrix`, `#data-skew`, and `#analytics-export-btn` (`Export Report`).
