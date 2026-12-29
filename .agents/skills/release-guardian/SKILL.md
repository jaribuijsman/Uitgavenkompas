---
name: release-guardian
description: Validate one Memento release against actual scope, CI evidence and deployed assets.
---

# Android

Use AGENTS.md §0.1 Quality Gates: commit the real workpackage evidence against the exact product/QA tree, check its receipt for release, and still verify actual required jobs, visual acceptance and signed artifact. Never claim final CI success in preflight.

1. Read AGENTS.md and the active workpackage; confirm authorized completed scope under AGENTS §7 (no separate publication approval), version, current releasebase and relevant diff. Honor explicit hold/test-only/stop instructions and unresolved release blockers.
   - For substantive function changes, verify the existing workpackage evidence of approved function re-evaluation, preserved contracts and relevant outcome tests. Do not add a separate release form or approval round; report unresolved material deviations under AGENTS.md.
2. Check only actually changed UI states against approved designs using available real screenshots; report missing proof as NIET GEVERIFIEERD. Do not invent acceptance. Known unaccepted material defects block release.
3. Set the definitive next version before full candidate QA. Finish candidate source and QA first; only the active WORKPACKAGE narrative and TECHNISCHE_ROADMAP may change afterward. Once the authorized workpackage is release-ready, start one regular release on feature/android-apk so it publishes after green gates, without asking for another approval. When an already validated candidate exists, promote it immediately if eligible; do not generate a separate candidate solely to wait for approval. Reuse an existing full candidate only if both workflow checks prove exact product/QA source, successful required jobs, unchanged published baseline, matching version and a valid signed artifact. Otherwise run the required build and checks once.
4. Verify published version, signed APK, update channel and exact CI run. Distinguish publication from installation and untested device behavior.

Report only verified results and material outstanding risks; no duplicate log, release form or approval round.
