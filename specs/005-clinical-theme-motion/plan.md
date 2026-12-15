# Implementation Plan: Blue-Fused Hospital Theme, Hairline Dividers & Motion

**Branch**: `005-clinical-theme-motion` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## Summary

Introduce a cohesive hospital blue-obsidian surface system (`app/globals.css`), gradient horizontal architectural hairlines (`.clinical-divider`), reusable Framer Motion spring-gliding `SegmentedTabs` (`components/ui/SegmentedTabs.js`), and refined `Button` micro-animations across all 6 App Router routes and `AppShell`.

## Technical Context

**Language/Version**: JavaScript + CSS (Tailwind v4) + Framer Motion (`^14.1.0`)  
**Affected Paths**: `app/globals.css`, `components/ui/SegmentedTabs.js`, `components/ui/Button.js`, `components/ui/AppShell.js`, `app/page.js`, `app/login/page.js`, `app/dashboard/page.js`, `app/analytics/page.js`, `app/admin/page.js`, `app/cookies/page.js`

## Constitution Check

1. **Zero Patient Data Egress**: PASS — Styling and UI motion only.
2. **Modular Architecture**: PASS — Single `SegmentedTabs` component reused across all 11 side-by-side button bars.
3. **Clinical Clarity & Verification**: PASS — Verified via `next build` and reduced-motion accessibility.
