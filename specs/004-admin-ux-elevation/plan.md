# Implementation Plan: Admin Governance Console UX & Guided Run Elevation

**Branch**: `004-admin-ux-elevation` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## Summary

Elevate `/admin` (`health-fednet/nextjs-frontend/app/admin/page.js`) and shared `StatTile` (`components/ui/StatTile.js`) so organization administrators have:
1. **Zero Visual Overflow**: Fix `StatTile` value truncation (`min-w-0` + `truncate tabular-nums`) and format the SHA-256 checkpoint digest cleanly without clipping.
2. **Full Training Controls in Admin (`#admin-quickrun`)**: Expose `+1 Round`, `+5 Rounds`, `Pause`/`Resume`, `Stop`, and `Reset R0` directly in a unified command bar powered by a single `runAdminTrainingAction` helper (matching `/api/fl/training`).
3. **Interactive Step-by-Step Tour (`HowToRunButton`)**: 5 container-anchored steps (`#admin-quickrun` → `#hyperparameters` → `#fleet-card` → `#security-policies` → `#consent-artifacts`) with above-container positioning, plain-English explanations, and post-run deep links into `/dashboard?tour=1` and `/analytics?tour=1`.
4. **Plain-English Admin Clarity**: Add concise helper subtitles under every hyperparameter field, human-readable profile presets (`Strict Privacy`, `Balanced (Recommended)`, `Fast Accuracy`), permanent `#approval-queue` anchor visibility, and a cleaner topbar (`Schema` moved into status bar).

## Constitution Check

1. **Zero Patient Data Egress**: PASS — Governance actions never access or move patient records.
2. **Modular FL Architecture**: PASS — Single `runAdminTrainingAction` handles all 6 training mutations without duplicating fetch boilerplate.
3. **RBAC & Session Integrity**: PASS — Calls authenticated `/api/fl/training` server routes gated by `requireOrgAuth`.
4. **Privacy & Crypto Honesty**: PASS — Preserves authentic SHA-256 checkpoint hash display (cleanly shortened with full value in tooltip `title`) and real DP ε limits.
5. **Verification**: PASS — Validated with production `next build`.
