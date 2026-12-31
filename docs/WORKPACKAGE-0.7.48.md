# Workpackage 0.7.48 — Boodschappen v03

Explicitly authorized full release of the corrected candidate. Functional, data, upgrade, build and signing gates remain unchanged; visual verification incomplete and expressly excepted for this release only. The scope of the exception is recorded in android-acceptance.json. Later releases must meet the normal reference contract. No physical device verification claimed.

```quality-gate
{
  "schema": 2,
  "version": "0.7.48",
  "baseline": "cab5b905d930bbcbe299bc15a938ae8f819303d4",
  "sourceCommit": "b57d2920d87b1834018c9a99f3cbf3e993277a63",
  "scope": "Boodschappen v03, full Android release of explicitly accepted candidate: separate shop screen, transient selection, guarded atomic completion, optional stock, stock counters, compact lists, legacy compatibility, updated tests and release-specific visual exception",
  "authorization": "Jari, 31-12-2026: Ik keur hem goed. Forceer publicatie. / Doe alles wat nodig is om te publiceren stop pas als dit daadwerkelijk is gebeurd",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Separate source review of existing owners/guard/IDs and specification review against original HTML SHA256 127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970. User explicitly accepts incomplete visual parity; no claim of pixel acceptance. Source commit and live planner coverage checked."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "Prototype exact hash verified, thirteen Chromium reference states captured in prior work; existing signed baseline verified.",
      "Seven isolated behavior assertions and actual storage-fixture tests executed locally against candidate, including atomic finish, quota failure rollback, undo, legacy flags and stock IDs. Node syntax check passed; final life-app blob matches local tested bytes.",
      "Five scoped visual exception assertions and ten JS parse checks against source commit passed. Live planner visual paths equal manifest coverage. Full browser, real Android, upgrade, signing and publication tests remain mandatory in CI; local secure browser origin blocked."
    ]
  },
  "visual": {
    "status": "exception",
    "approval": "Jari, 31-12-2026: Ik keur hem goed. Forceer publicatie. / Doe alles wat nodig is om te publiceren stop pas als dit daadwerkelijk is gebeurd",
    "evidence": [
      "Original approved prototype retained; visual comparison and physical device testing not completed. Eight registered states explicitly excepted for 0.7.48 against exact published baseline only. No approved references replaced, no claim of visual pass."
    ]
  }
}
```
