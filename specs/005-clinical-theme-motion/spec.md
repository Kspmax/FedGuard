# Feature Specification: Blue-Fused Hospital Theme, Hairline Dividers & Smooth Segmented Motion

**Feature Branch**: `005-clinical-theme-motion`  
**Created**: 2026-12-15  
**Status**: Implemented & Verified  
**Input**: Fuse hospital cobalt/cyan blue into black dark-mode surfaces, add sleek horizontal hairline dividers across sections, and add smooth spring animations when moving side by side across buttons.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Blue-Fused Hospital Atmosphere & Sleek Section Dividers (Priority: P1)

Users opening FedGuard in either Dark Mode or Light Mode see deep midnight navy-obsidian surfaces (`#04070e`, `#08101e`, `#192944`) fused with soft clinical cyan/cobalt highlights (`#38bdf8`) instead of flat pitch-black boxes, separated cleanly by `.clinical-divider` horizontal gradient hairlines across headers, sidebars, KPI rows, charts, and footers.

**Why this priority**: Establishes an unmistakable clinical hospital telemetry identity while keeping contrast crisp and scannable.

**Independent Test**: Toggle Dark and Light themes on `/`, `/dashboard`, `/analytics`, `/admin`, `/login`, and `/cookies`; verify blue-fused surfaces render without text contrast regressions and gradient horizontal hairlines separate major bands cleanly.

**Acceptance Scenarios**:

1. **Given** Dark Mode is active, **When** viewing any FedGuard route, **Then** background and cards render deep navy-obsidian surfaces with `#192944` blue-slate hairline borders and `#38bdf8` focus rings.
2. **Given** Light Mode is active, **When** viewing any FedGuard route, **Then** cool daylight slate surfaces (`#f8fafd`) pair seamlessly with `.clinical-divider` horizontal separators.

---

### User Story 2 - Spring-Animated Side-by-Side Button Transitions (Priority: P1)

Users clicking across any horizontal segmented button bar — `/` Protocol Steps (`01`..`04`), `/login` `Sign In` / `Sign Up` & `Doctor` / `Organization`, `/dashboard` `FL Controls` / `CAD Screener`, Node filters, Log filters, `/analytics` Baselines / ROC Presets / Regions, and `/admin` Governance Presets — see the active pill glide smoothly horizontally via Framer Motion spring physics while honoring system `prefers-reduced-motion`.

**Why this priority**: Smooth horizontal spatial continuity makes multi-option controls intuitive and tactile without slowing interaction.

**Independent Test**: Click adjacent tabs inside `SegmentedTabs` groups across `/`, `/login`, `/dashboard`, `/analytics`, and `/admin` and verify smooth sliding active background highlight plus `Button` press/hover micro-transitions.

**Acceptance Scenarios**:

1. **Given** a `SegmentedTabs` group is rendered, **When** switching from tab A to tab B, **Then** the shared `layoutId` active pill animates smoothly horizontally between buttons without clipping labels.
2. **Given** `prefers-reduced-motion: reduce` is enabled in OS/browser settings, **When** switching tabs, **Then** `useReducedMotion()` collapses spring travel to near-instant `0.01s` transition cleanly.

---

### Edge Cases

- What happens when `SegmentedTabs` wraps onto two lines on very narrow `< 360px` viewports? Framer Motion `layoutId` interpolates across wrapped positions cleanly without overflowing container bounds.
- What happens if an arbitrary ROC threshold slider value doesn't match a preset button? `SegmentedTabs` clears the active pill cleanly without ghosting until a matching preset or `Optimal J` is active.

## Requirements *(mandatory)*

- **FR-001**: System MUST define cool clinical daylight and blue-fused dark obsidian tokens (`--background`, `--card`, `--border`, `--ring`, `--sidebar`) in `app/globals.css`.
- **FR-002**: System MUST provide `.clinical-divider` and `.clinical-divider-subtle` horizontal hairline separators across `AppShell` and major layout bands of `/`, `/login`, `/dashboard`, `/analytics`, `/admin`, and `/cookies`.
- **FR-003**: System MUST provide reusable `SegmentedTabs` (`components/ui/SegmentedTabs.js`) using isolated per-group `layoutId` spring transitions and `useReducedMotion()` accessibility support across all horizontal tab/preset/filter groups.
- **FR-004**: Standard `Button` variants MUST apply crisp hover border highlights and tactile `active:scale-[0.97]` transitions (`duration-200 ease-out`).

### Key Entities

- **SegmentedTabItem**: `{ value, label, icon?, id?, title? }` representing an accessible `role="tab"` option inside `SegmentedTabs`.

## Success Criteria *(mandatory)*

- **SC-001**: All 11 horizontal button groups across `/`, `/login`, `/dashboard`, `/analytics`, and `/admin` use `SegmentedTabs` with distinct `layoutId` namespaces.
- **SC-002**: Both light (`#f8fafd`) and blue-obsidian dark (`#04070e`) palettes maintain crisp legibility and compile via `next build` with exit code `0`.

## Assumptions

- `framer-motion` (`^14.1.0`) remains installed in `nextjs-frontend/package.json`.
- Hardware-accelerated transform animations stay lightweight alongside live telemetry charts.
