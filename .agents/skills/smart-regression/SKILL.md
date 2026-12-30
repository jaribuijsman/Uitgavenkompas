---
name: smart-regression
description: Select proportionate existing checks for implementation, bugs, CI and test changes. Use when executable behavior changes; not for ordinary questions or docs-only copy edits.
---

# Workflow

Use AGENTS.md §0.1 Quality Gates: test exact final bytes, preserve raw output and source identity, and review negative cases. The regular Android workflow checks the existing workpackage evidence; do not add duplicate workflows or use a receipt to bypass real tests.

1. GPT/ChatGPT, Codex and Work must follow the same `AGENTS.md` workflow, with no tool-specific exceptions. Read `AGENTS.md`, `tests/ci-plan.cjs`, `tests/ci-plan-regression.cjs`, `tests/ci-groups.cjs` and workflow; these are authoritative until changed in an authorized, reviewed workpackage.
2. Inspect the actual diff, affected dependency graph, side effects and event handlers. Distinguish narrow change from shared application entrypoint.
   - For approved function improvements, test the intended user outcome and applicable preserved contracts, not merely legacy markup or implementation details. Use comparable fixtures for before/after behavior, and relevant output evaluations for AI changes; migrate valid unique assertions to the current owner. Do not weaken safety or skip required tests to claim efficiency.
3. Use Android planner's verified local-presentation/full coverage (AGENTS risk levels still apply). Never manually demote high-risk files or skip mandatory upgrade tests.
4. Run the smallest relevant local test first. Save coherent changes on the authorized workbranch; use one integrated Android route. AGENTS §7 determines Full versus eligible Quick Release timing. The planner preserves unique safety coverage; deferred suites run on the same source after publication. Hand off once without repeated AI polling; inspect only new failed logs and fix the cause. If a local browser or shell is not available, report that evidence as unverified.
5. Propose any path-to-tier refinement with matching regression tests, negative tests and evidence that state mutations cannot be misclassified. Keep the mixed `memento-life-app.js` module high until a tested presentation/persistence split exists.
6. Report commands, scope, runtime, coverage and residual risks; compare runtime to prior runs only using real timing data.

## Prototypebewijs

**Technisch bewijs, zonder extra workflow.** Bij een compacte handmatige prototypecontrole: registreer in de bestaande ontwerp-/acceptatiematrix de exacte HTML-hash, viewport, werkelijk doorlopen routes, bevindingen en relevante beelden; bewaar deze met de referentie. Voor toepasselijke geautomatiseerde lokale prototypetests gebruik de bestaande eigen testjourneys met `node scripts/quality-gates.cjs --prototype-run HTML REPORT COMMAND [ARGS...]`. Bewaar HTML, REPORT, REPORT.log, testbron, reproduceerbare setup en relevante beelden/manifest in dezelfde privébundel. Controleer bij overdracht `node scripts/quality-gates.cjs --prototype-check HTML REPORT`; wijzigingen aan geraakte bron/assets/tests vereisen gerichte hertest of bewijs van ongewijzigde toepasselijkheid. Gebruik de wrapper op de daadwerkelijke test van die HTML, niet een dummycommando. Als de omgeving de wrapper niet kan draaien: gelijkwaardig werkelijk testbewijs met SHA-256 vóór/na, ruwe output en exitstatus bewaren; vermeld afwijking en beperkingen. Dit is bewijs van bestandshash en uitvoering, geen automatische semantische ontwerpacceptatie.

## Boundaries

Follow repository `AGENTS.md` and higher-priority instructions. Never assume tool access or report tests, GitHub writes, deployments, calendar changes, or app integrations as complete without evidence.

## Workflowtriggers

Geen lokale clone, HTTP-browser of handmatige workflow-dispatch nodig om bestaande CI te starten: commit een expliciet checkpoint op de actieve `work/memento-<versie>`-branch met onderwerp `Review Android knowledge` (of `icons`, `journal`, `fitness`). Dit start de bestaande read-only Visual Review met de bijbehorende core-contracten en 393px-browsertest. Voeg uitsluitend bij een aantoonbaar layout-/interactierisico ` matrix` toe voor 360/393/412/480px. Gewone pushes voeren deze tests niet uit; de handmatige modes blijven beschikbaar. Een review is geen kandidaat- of publicatiebewijs. Gebruik de GitHub-connector voor commit, runstatus, logs en artifacts; herstart bij gelijke SHA alleen de falende jobs. Geen secrets, release of nieuwe workflow voor deze route.


`Candidate Android <versie>` of workflow-dispatchmodus `candidate` start de toepasselijke kandidaatcontrole (volledig of geverifieerd hergebruik volgens hieronder). Gebruik `Validate integrated Android workpackage <versie>` voor de bestaande niet-release werkpakket-QA indien de actuele workflow dit ondersteunt. Geen extra CI-run voor administratieve documentatie.

## Geïsoleerde testcorrecties

De gewone kandidaatworkflow probeert één eerdere werkelijk gebouwde kandidaat te hergebruiken bij uitsluitend wijzigingen aan expliciet aan één domein toegewezen zelfstandige browser-testbestanden. Herhaal alleen gewijzigde of niet-geslaagde domeinen; hergebruik de APK, browser- en native resultaten uitsluitend na GitHub-job-/bron-/baseline-/artifactverificatie. Shared helpers, workflow, planner, productcode, versie, onbekende bestanden, ontbrekend bewijs of ongeschikte kandidaat houden de volledige route. De lichte core- en bundelcontracten blijven draaien. Geen handmatige groenverklaring; geen recursief hergebruik van gedeeltelijke runs. Bij ongewijzigde SHA uitsluitend de falende job opnieuw starten.

Een expliciete commit `Validate Android tooling <onderwerp>` op de werkbranch gebruikt alleen de bestaande quick-route (core, syntaxis, bundelcontracten), zonder kandidaat-APK, browser-/native matrix of publicatie. Geschikt voor afgebakende CI-tooling, niet als vervanging voor kandidaat-QA bij productwijzigingen.
