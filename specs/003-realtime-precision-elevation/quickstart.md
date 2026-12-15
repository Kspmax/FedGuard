# Quickstart & Verification Checklist: Real-Time Precision Elevation

1. Start frontend locally: `npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run dev`
2. Verify `/`: Live Sync pill displays active status + synced time + latency; footer & header read `FedGuard`.
3. Verify `/login`: Toggle cleanly between `Doctor` and `Organization` role pills inside a minimal Sign-In card.
4. Verify `/dashboard`:
   - Sign in as Organization → test **Auto-Run** live round progression (`+1 Round` runs cleanly every 2.5s until Paused, Stopped, or ε limit).
   - Switch to **CAD Screener** → expand **All 13 Biomarkers** → score `CAD Row (#3)` and observe stratified clinical badge.
5. Verify `/analytics`: Click **Optimal (J)** ROC preset and inspect live Sensitivity, Specificity, Precision, and F1 metrics.
6. Verify `/admin`: Test `Strict DP` / `ABDM Balanced` presets, range validation, live sync badge, and `<HowToRunButton />` container tour.
7. Verify `/cookies`: Confirm `FedGuard` branding and `15 December 2026` effective date.
8. Run `npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build`.
