# Specification Quality Checklist: Admin Governance Console UX & Guided Run Elevation

**Purpose**: Validate `/admin` requirement completeness, layout integrity, plain-language clarity, and RBAC safety  
**Created**: 2026-12-15  
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] Every UX defect identified from review (`StatTile` hash clipping, missing Pause/Stop/Reset, dense jargon, missing empty-state anchor) is explicitly addressed
- [x] All mandatory Spec Kit sections (`User Scenarios`, `Edge Cases`, `Requirements`, `Key Entities`, `Success Criteria`, `Assumptions`) are complete
- [x] Plain-English user guidance and preset wording are verifiable

## Requirement Completeness & Validity

- [x] `StatTile` overflow prevention (`min-w-0 truncate tabular-nums`) is specified (`FR-001`, `SC-001`)
- [x] Interactive `<HowToRunButton />` container tour spans `#admin-quickrun`, `#hyperparameters`, `#fleet-card`, `#security-policies`, and `#consent-artifacts` (`FR-002`, `SC-002`)
- [x] Complete admin training lifecycle (`+1`, `+5`, `Pause`/`Resume`, `Stop`, `Reset`) with `isSteppingRound` lock specified (`FR-003`)
- [x] Plain-English presets and 1-line explanations under all 6 hyperparameter inputs specified (`FR-004`)
- [x] `#approval-queue` permanent anchor rendering for 0-pending empty state specified (`FR-005`, `SC-002`)
- [x] Clean topbar + live latency ping + hyperparameter bounds validation specified (`FR-006`, `FR-007`)

## Constitution & Compliance Alignment

- [x] Principle I (Zero Patient Data Egress): Admin queue & consent artifacts remain strictly cohort-level
- [x] Principle III (Server-Side RBAC): `/admin` mutations flow through `requireOrgAuth`-gated `/api/fl/*` endpoints
- [x] Principle IV (Honest Crypto Display): Full SHA-256 checkpoint hash preserved in tooltip while shortened cleanly in card
- [x] Principle V (Clinical Clarity & Verification): Verified via `next build` (`SC-003`)
