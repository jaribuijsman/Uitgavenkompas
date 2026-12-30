---
name: release-guardian
description: Validate and publish an authorized, completed Android workpackage. Use for candidate promotion or release; not research, design-only, or documentation-only changes.
---

# Android

Use AGENTS.md §0.1 Quality Gates: commit the real workpackage evidence against the exact product/QA tree, check its receipt for the selected release route; required jobs, visual acceptance and signed artifact remain evidence-based. Quick Release defers only designated checks under AGENTS §7. Never claim final CI success in preflight.

1. Read AGENTS.md and the active workpackage; confirm authorized completed scope under AGENTS §7 (no separate publication approval), version, current releasebase and relevant diff. Honor explicit hold/test-only/stop instructions and unresolved release blockers.
   - For substantive function changes, verify the existing workpackage evidence of approved function re-evaluation, preserved contracts and relevant outcome tests. Do not add a separate release form or approval round; report unresolved material deviations under AGENTS.md.
2. Check only actually changed UI states against approved designs using available real screenshots; report missing proof as NIET GEVERIFIEERD. Do not invent acceptance. Known unaccepted material defects block release. On eligible Quick Release only, pending final visual comparison is recorded honestly and reviewed after publication.
3. Set the definitive version before candidate QA.
   - Choose the authorized route under AGENTS §7. Full: promote a verified existing candidate immediately when eligible; otherwise start the regular release workflow. Quick Release: only if planner eligibility is proven and no matching candidate exists; one quick release trigger. No duplicate APK solely for approval.
   - Normal promotion requires identical product/QA source, all required successful jobs, the same published baseline, matching version and an available valid signed APK. Only the active WORKPACKAGE narrative and TECHNISCHE_ROADMAP may differ.
   - An isolated domain-test repair can reuse proven independent jobs and the original APK under the verified repair contract below; the repaired candidate must bind the final test source. Shared/unknown changes follow the full route.
   - Do not ask for a second product approval when AGENTS.md §7 authorizes publication.
4. Hand off to GitHub under AGENTS §7; inspect the trigger once and stop active AI status checks. Report transferred versus actually published, and open QA. At a later explicit status/failure check verify published version, signed APK, update channel, exact CI run and any post-publication QA. Distinguish publication from installation and untested device behavior.

Report only verified results and material outstanding risks; no duplicate log, release form or approval round.

## Brongebonden Quality Gate-bewijs

Voor een kandidaat of release: voeg in het **bestaande actieve WORKPACKAGE** één JSON-codeblok met taal `quality-gate` toe, naast de bestaande maximaal acht acceptatiecriteria en hun bewijs. Geen extra document. Zet de definitieve versie en commit alle product-/QA-bron eerst; registreer `sourceCommit` (exacte bekende commit-SHA) óf bepaal `sourceDigest` via `node scripts/quality-gates.cjs --digest` op exact die commit. CI berekent bij `sourceCommit` zelf de digest na zo nodig read-only ophalen; een GitHub-only agent hoeft geen lokale Git-clone of extra CI-run voor de hash te maken. Alleen de actuele werkpakketnotitie en technische roadmap zijn uitgesloten van de digest, conform CI 3.0. Velden:

- `schema: 1`, `version`: definitieve packageversie, `baseline`: geverifieerde gepubliceerde commit-SHA, exact één van `sourceCommit`: de 40-tekens broncommit of `sourceDigest`: de gemeten SHA-256, `scope`: concrete scope, `authorization`: vindplaats van autorisatie, `blockers`: lijst met open blokkerende punten (moet leeg zijn), `review: {kind: "self" of "independent", evidence: "vindplaats review"}`.
- `gates` bevat exact `preparation`, `design`, `delivery` en `visual`; elk object heeft `status` en `evidence` (niet-lege lijst van concrete vindplaatsen, voor niet-toepasselijk ook reden). Status `pass`; alleen design/visual mogen `not-applicable` zijn indien aantoonbaar niet van toepassing. `delivery` betreft afgeronde preflight en lokaal/gericht bewijs, niet alvast geslaagde eind-CI. Alleen visual mag `pending` zijn bij kandidaat of aantoonbaar toegestane Quick Release (niet volledige release); `exception` alleen voor een concrete expliciete uitzondering van Jari met veld `approval`. Vul geen fictieve waarden in.
- De bestaande Android-workflow controleert het blok vóór kandidaat/release en opnieuw vóór publicatie. Voor eigen controle op de committed tree: `node scripts/quality-gates.cjs --check BASELINE candidate`, `release` of `fast-release` (uitsluitend met bewezen planner-eligibility). Quick Release vereist aanvullend `releaseStrategy: "quick"` en `releaseStrategyApproval` met de concrete autorisatievindplaats. Het receipt bewijst geen uitgevoerde nacontrole. Verouderde/missende bronbinding, status, bewijsvelden en gemelde blockers falen. De controle bewijst **niet** dat een tekstuele bronverwijzing klopt, een agent een bron daadwerkelijk gelezen heeft, de scope volledig is of een ontwerp goed is. Daarvoor blijven de bovenstaande poorten en review verplicht. De werkelijke geselecteerde CI, acceptatie-/veiligheids- en APK-poorten blijven beslissend; uitsluitend §7 bepaalt welke vóór of na publicatie draaien. Geen herschreven bewijs om een onvoltooide poort groen te maken.

## Workflowtriggers

Gebruik de triggers uit AGENTS §7: `Release Android <versie>` (volledig) of exact `Release Android <versie> quick` (geschikte Quick Release), of workflow-dispatchmodus `release` met passende strategy; geen trigger bij onvoltooid werk. Kandidaat en QA: smart-regression. Controleer actuele workflow en exacte versie.

## Ondertekening en publicatie

Use the existing signing configuration and signed candidate promotion until the separately authorized migration is completed. No key change or bypass of existing security checks. The deferred design is recorded in the roadmap. Verify the signed artifact, baseline, versionCode and previous signing certificate; re-download and compare the published APK. Reuse an existing release only when commit and APK bytes match.

Een gerepareerde kandidaat heeft een afzonderlijk automatisch `memento-repair-proof` artifact in de bestaande workflow. De releaseplanner herleidt de eerdere echte geslaagde jobs, werkelijk opnieuw uitgevoerde domeinjobs en de originele APK-provenance opnieuw uit GitHub. De publicatiejob controleert zowel de finale kandidaatbron als de beperkte afwijking van de APK-bron en de exacte APK-hash. Niet-geverifieerd bewijs blokkeert promotie.
