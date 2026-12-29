---
name: release-guardian
description: Validate one Memento release against actual scope, CI evidence and deployed assets.
---

# Android

1. Read AGENTS.md and the active workpackage; confirm release authorization, version, current releasebase and relevant diff.
   - For substantive function changes, verify the existing workpackage evidence of approved function re-evaluation, preserved contracts and relevant outcome tests. Do not add a separate release form or approval round; report unresolved material deviations under AGENTS.md.
2. Check only actually changed UI states against approved designs using available real screenshots; report missing proof as NIET GEVERIFIEERD. Do not invent acceptance. Known unaccepted material defects block release.
3. Start one regular release on feature/android-apk. Reuse an existing full candidate only if the workflow proves equivalent source and QA, successful required jobs and a valid signed artifact. Otherwise run the required build and checks once.
4. Verify published version, signed APK, update channel and exact CI run. Distinguish publication from installation and untested device behavior.

# Historical web / PR — only if explicitly reactivated

Follow the existing planner and AGENTS.md. Confirm exact PR head, successful applicable checks and relevant visual acceptance; merge only with authorization. Use tests/ci-postmerge.cjs only for proven identical-tree postmerge reuse. Verify live assets separately.

Report only verified results and material outstanding risks; no duplicate log, release form or approval round.
