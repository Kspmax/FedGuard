# Specification Quality Checklist: Interactive Step-by-Step Run Guide

**Purpose**: Validate completeness, accessibility, viewport safety, and constitution alignment  
**Created**: 2026-12-15  
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] Focused on operator and clinician onboarding clarity without technical clutter
- [x] Every user journey (`Home -> Dashboard -> Analytics`) has clear entry and exit transitions
- [x] All mandatory sections (`User Scenarios`, `Edge Cases`, `Requirements`, `Key Entities`, `Success Criteria`, `Assumptions`) are complete

## Requirement Completeness & Validity

- [x] Smooth scroll + live bounding-box re-measurement on resize and scroll specified (`FR-002`, `FR-004`)
- [x] Preferred above-container step placement with top-clearance fallback specified (`FR-003`)
- [x] Keyboard accessibility (`Escape`, `ArrowRight`, `ArrowLeft`) and dot/button navigation specified (`FR-005`)
- [x] Role-aware guidance for Doctor vs Organization viewers on `#training-card` specified (`FR-007`)
- [x] Explicit "After the Run" post-training clinical screening, ROC/fairness validation, and JSON/`.pt` export steps included (`FR-006`, `FR-008`)
- [x] Cross-page `?tour=1` auto-launch without React Suspense errors verified (`FR-008`, `FR-009`)
- [x] All `SC-002` DOM target IDs match implemented routes exactly (`#hero-section`, `#network-section`, `#export-actions`, `#analytics-export-btn`)

## Constitution & Compliance Alignment

- [x] Principle I (Zero Patient Data Egress): Tour inspects DOM geometry only
- [x] Principle III (Server-Side RBAC): Never bypasses `isOrg` guards; directs Doctor viewers to Organization sign-in when FL mutations are needed
- [x] Principle V (Clinical Clarity & Verification): Passes production `next build` (`SC-004`)
