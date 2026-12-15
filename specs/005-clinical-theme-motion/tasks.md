---
description: "Task list for Blue-Fused Hospital Theme, Hairline Dividers & Motion (005-clinical-theme-motion)"
---

# Tasks: Blue-Fused Hospital Theme, Hairline Dividers & Motion

**Input**: Design documents from `/specs/005-clinical-theme-motion/`

## Phase 1: Theme Tokens & Reusable UI Primitives

- [X] T001 Define blue-fused obsidian dark tokens, cool clinical light tokens, and `.clinical-divider` / `.clinical-divider-subtle` classes in `health-fednet/nextjs-frontend/app/globals.css`
- [X] T002 Create accessible `SegmentedTabs` component with Framer Motion `layoutId` spring slide and `useReducedMotion` in `health-fednet/nextjs-frontend/components/ui/SegmentedTabs.js`
- [X] T003 Enhance `Button` transitions and clinical sky-blue hover states in `health-fednet/nextjs-frontend/components/ui/Button.js`
- [X] T004 Add horizontal `.clinical-divider` header & nav-section hairlines in `health-fednet/nextjs-frontend/components/ui/AppShell.js`

## Phase 2: Page Integration

- [X] T005 Wire `SegmentedTabs` and `.clinical-divider` separators into `health-fednet/nextjs-frontend/app/page.js` and `health-fednet/nextjs-frontend/app/login/page.js`
- [X] T006 Wire `SegmentedTabs` and `.clinical-divider` separators into `health-fednet/nextjs-frontend/app/dashboard/page.js`, `health-fednet/nextjs-frontend/app/analytics/page.js`, `health-fednet/nextjs-frontend/app/admin/page.js`, and `health-fednet/nextjs-frontend/app/cookies/page.js`

## Phase 3: Accessibility & Verification

- [X] T007 Verify `npm --prefix "c:\FINAL YEAR PROJECT\health-fednet\nextjs-frontend" run build` exits with code `0`
