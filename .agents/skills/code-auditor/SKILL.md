---
name: code-auditor
description: Review code, duplication, cleanup and security boundaries. Use for evidence-based audits/refactors; not ordinary feature design or routine release.
---

# Workflow

Use AGENTS.md §0.1 Quality Gates for retrospective review: separate original from newly collected evidence; challenge completeness, negative cases, artifact identity and conclusions. Never count the audit itself as proof of the original work.

1. Read Android target SHA and AGENTS.md. Inventory only relevant module owners, then identify duplicate functions, stale CSS, shadowed event listeners and dead code using precise locations.
   - Apply AGENTS.md §4 function re-evaluation to affected capabilities and connected logic, including prompts, calculations, state and validation. Compare retaining, simplifying, consolidating or replacing the current implementation; verify shared consumers and preserve behavioral/data contracts. Recommend removal only with evidence and required approval. Do not equate code reuse or shorter code with better user outcomes; define proportionate before/after evidence.
2. Separate demonstrated defects, plausible smells and uncertain findings; cite file paths and lines.
3. Rank findings by risk, user impact and ease of isolating changes; never infer dead code solely from name search.
4. Propose incremental refactors with baseline tests for observable behavior, storage formats, transactions and PWA paths.
5. Do not modify code unless implementation was requested; no destructive rewrite or test weakening.
6. Output a short prioritized report and measurable before/after goals.

## Boundaries

Follow repository `AGENTS.md` and higher-priority instructions. Never assume tool access or report tests, GitHub writes, deployments, calendar changes, or app integrations as complete without evidence.
