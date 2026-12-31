---
name: release-guardian
description: Validate and publish an authorized, completed Android workpackage. Use for candidate promotion or release; not research, design-only, or documentation-only changes.
---

# Android

Volg AGENTS.md §7. Controleer technisch vereist brongebonden bewijs, toepasselijke echte jobs, visuele acceptatie en getekend artifact; preflight is geen eind-CI.

1. Controleer actuele autorisatie, afgeronde scope, versie, baseline en werkelijke diff. Geen tweede toestemming; respecteer stop en blokkades.
2. Check only actually changed UI states against approved designs using available real screenshots; report missing proof as NIET GEVERIFIEERD. Do not invent acceptance. Known unaccepted material defects block release.
3. Set the definitive version before candidate QA.
   - Choose the authorized route under AGENTS §7. Full: promote a verified existing candidate immediately when eligible; otherwise start the regular release workflow. Quick Release: only if planner eligibility is proven and no matching candidate exists; one quick release trigger. No duplicate APK solely for approval.
   - Normal promotion requires identical product/QA source, all required successful jobs, the same published baseline, matching version and an available valid signed APK. Only the active WORKPACKAGE narrative and TECHNISCHE_ROADMAP may differ.
   - An isolated domain-test repair can reuse proven independent jobs and the original APK under the verified repair contract below; the repaired candidate must bind the final test source. Shared/unknown changes follow the full route.
   - Do not ask for a second product approval when AGENTS.md §7 authorizes publication.
4. Hand off to GitHub under the hard stop in AGENTS §7. Trigger the authorized route once; use only the direct trigger response, report the handoff and link immediately, then end the turn. No separate run/status lookup, polling, logs, artifacts or repair after acceptance; an ambiguous response is reported as uncertain without retry. Jari monitors. Only on a new explicit status/failure/follow-up request verify the relevant evidence; distinguish publication from installation and untested device behavior.

Report only verified results and material outstanding risks; no duplicate log, release form or approval round.

## Brongebonden Quality Gate-bewijs

Eén JSON-codeblok `quality-gate` in het actieve WORKPACKAGE; geen extra formulier. Commit definitieve product-/QA-bron eerst. Gebruik schema 2 met `version`, gepubliceerde `baseline`, exact één van `sourceCommit` (40-tekens SHA) of `sourceDigest` (SHA-256 via `node scripts/quality-gates.cjs --digest`), `scope`, `authorization`, lege `blockers` en `review: {kind: "self" of "independent", evidence: "vindplaats"}`.

- `preflight: {status: "pass", evidence: [...]}`: concrete broncontrole, toepasselijke voorbereiding/ontwerpcriteria, verificatie en review. Niet alvast eind-CI groen verklaren.
- `visual: {status: "pass" | "not-applicable" | "pending" | "exception", evidence: [...]}`: motiveer niet-toepasselijkheid; pending alleen kandidaat, Quick vereist visueel bewijs of de uitdrukkelijke uitzondering uit AGENTS §7; exception uitsluitend expliciete concrete toestemming met `approval`. Beide bewijslijsten zijn niet leeg.
- Quick Release: aanvullend `releaseStrategy: "quick"` en `releaseStrategyApproval` met expliciete autorisatievindplaats. Schema 1 blijft leesbaar voor bestaande brongebonden receipts.

CI bindt bewijs aan exacte bron, baseline en versie, controleert werkelijke vereiste jobs, APK en signing. Alleen actief werkpakket en roadmap zijn uitgesloten van de digest. Controle: `node scripts/quality-gates.cjs --check BASELINE candidate|release|fast-release` (kies één modus). Receipt is geen zelfstandig bewijs van agentonderzoek, ontwerpgetrouwheid of geslaagde nacontrole. Geen fictief bewijs of omzeiling.

## Workflowtriggers

Gebruik de triggers uit [Android build](../../../.github/workflows/android-build.yml) op de releasebranch volgens AGENTS §7: `Release Android <versie>` (volledig) of exact `Release Android <versie> quick` (geschikte Quick Release), of workflow-dispatchmodus `release` met passende strategy; geen trigger bij onvoltooid werk. Kandidaat en QA: smart-regression. Controleer actuele workflow en exacte versie.

## Ondertekening en publicatie

Use the existing signing configuration and signed candidate promotion until the separately authorized migration is completed. No key change or bypass of existing security checks. The deferred design is recorded in the roadmap. The workflow verifies the signed artifact, baseline, versionCode and previous signing certificate and re-downloads and compares the published APK as required by the existing release contract. AI reviews the applicable evidence before triggering when required for promotion, or on a new explicit follow-up request; never as a post-trigger status loop. Reuse an existing release only when commit and APK bytes match.

Een gerepareerde kandidaat heeft een afzonderlijk automatisch `memento-repair-proof` artifact in de bestaande workflow. De releaseplanner herleidt de eerdere echte geslaagde jobs, werkelijk opnieuw uitgevoerde domeinjobs en de originele APK-provenance opnieuw uit GitHub. De publicatiejob controleert zowel de finale kandidaatbron als de beperkte afwijking van de APK-bron en de exacte APK-hash. Niet-geverifieerd bewijs blokkeert promotie.
