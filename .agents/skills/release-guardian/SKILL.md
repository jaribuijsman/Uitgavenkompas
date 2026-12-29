---
name: release-guardian
description: Validate one Memento release against actual scope, CI evidence and deployed assets.
---

# Android

1. Read AGENTS.md and the active workpackage; confirm release authorization, version, current releasebase and relevant diff.
   - For substantive function changes, verify the existing workpackage evidence of approved function re-evaluation, preserved contracts and relevant outcome tests. Do not add a separate release form or approval round; report unresolved material deviations under AGENTS.md.
2. Check only actually changed UI states against approved designs using available real screenshots; report missing proof as NIET GEVERIFIEERD. Do not invent acceptance. Known unaccepted material defects block release.
3. Set the definitive next version before full candidate QA. Finish candidate source and QA first; only the active WORKPACKAGE narrative and TECHNISCHE_ROADMAP may change afterward. With explicit publication approval, start one regular release on feature/android-apk. Reuse an existing full candidate only if both workflow checks prove exact product/QA source, successful required jobs, unchanged published baseline, matching version and a valid signed artifact. Otherwise run the required build and checks once.
4. Verify published version, signed APK, update channel and exact CI run. Distinguish publication from installation and untested device behavior.

Report only verified results and material outstanding risks; no duplicate log, release form or approval round.
