---
name: feature-architect
description: Translate a Memento feature request into a bounded Android contract; evaluate existing functionality and modern alternative interactions before implementation.
---

# Workflow

Use AGENTS.md §0.1 Quality Gates: close preparation before architectural choices; map affected owners/consumers, alternatives and complete journeys before prototype work.

1. Clarify intended behavior only when the task truly cannot proceed; otherwise use explicit assumptions and record them.
2. Inspect AGENTS.md, current Android target/release branch and actual owning modules; map existing input flows, edit paths, state and storage schema.
   - Apply mandatory function re-evaluation in AGENTS.md §4 and DESIGN.md: assess every affected capability and connected handler, prompt, validation and data route against its actual user goal, friction, overlap, alternatives and risks. Compare retain/simplify/improve/consolidate/replace (removal only as an explicit proposal), justify the choice in the existing coverage matrix, and specify measurable or testable outcomes. Reuse sound owners and contracts, not blindly the old implementation; material changes require approval.
3. Define user journey, edge cases, accessibility and mobile states. Include create/edit/delete, validation, failure and offline behavior when relevant.
   - Apply the binding end-to-end UX contract in DESIGN.md: trace actual entry point → meaningful decisions and nested actions → confirmation/persistence → visible result → natural next action/return/reopen. Cover relevant cancel, back, failure/retry and context preservation. Minimize unnecessary taps, keyboard changes and navigation without losing functions or safeguards; carry the complete affected journey into the existing coverage matrix and interactive prototype, not a separate handoff.
4. Build requirement → existing capability → necessary change → acceptance test mapping. Avoid designing parallel editors for existing features.
5. Identify data migration and privacy risks; produce a bounded Android workpackage plan with cohesive changes.
6. Return a concise implementation spec and testable acceptance checklist; no code changes in planning-only requests.

## Boundaries

Follow repository `AGENTS.md` and higher-priority instructions. Never assume tool access or report tests, GitHub writes, deployments, calendar changes, or app integrations as complete without evidence.
