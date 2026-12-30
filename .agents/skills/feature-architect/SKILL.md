---
name: feature-architect
description: Define or change Android features, data flows, prompts or integrations. Use before substantive functionality/architecture work; not simple copy or colour corrections.
---

# Workflow

Use AGENTS.md §0.1 Quality Gates: close preparation before architectural choices; map affected owners/consumers, alternatives and complete journeys before prototype work.

1. Clarify intended behavior only when the task truly cannot proceed; otherwise use explicit assumptions and record them.
2. Inspect AGENTS.md, current Android target/release branch and actual owning modules; map existing input flows, edit paths, state and storage schema.
   - Apply the function re-evaluation in AGENTS.md §4.
3. Define user journey, edge cases, accessibility and mobile states. Include create/edit/delete, validation, failure and offline behavior when relevant.
   - Apply Signature §8.4 to the complete affected journey.
4. Build requirement → existing capability → necessary change → acceptance test mapping. Avoid designing parallel editors for existing features.
5. Identify data migration and privacy risks; produce a bounded Android workpackage plan with cohesive changes.
6. Return a concise implementation spec and testable acceptance checklist; no code changes in planning-only requests.

## Boundaries

Follow repository `AGENTS.md` and higher-priority instructions. Never assume tool access or report tests, GitHub writes, deployments, calendar changes, or app integrations as complete without evidence.
