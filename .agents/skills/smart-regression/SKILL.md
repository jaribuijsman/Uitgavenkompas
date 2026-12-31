---
name: smart-regression
description: Select proportionate checks for interactive prototypes, implementation, bugs, CI and test changes. Use before controlled prototype delivery or executable behavior changes; not for ordinary questions or docs-only copy edits.
---

# Workflow

Volg AGENTS.md §3–5. Test het publieke observeerbare gedrag op exacte finale bron; behoud unieke veiligheidsdekking en echte bewijsidentiteit. Voor ontwerp-only gebruik uitsluitend Prototypebewijs hieronder; de volgende productie-, planner- en CI-stappen gelden alleen bij toepasselijke implementatie/tooling.

1. Gebruik voor selectie de planner uit AGENTS §0 en de toepasselijke workflow. Bij wijziging aan selectie of uitvoering ook tests/ci-plan-regression.cjs, tests/ci-suites.cjs, tests/ci-groups.cjs en betrokken scripts/android-ci-*.cjs.
2. Inspect the actual diff, affected dependency graph, side effects and event handlers. Distinguish narrow change from shared application entrypoint.
   - For approved function improvements, test the intended user outcome and applicable preserved contracts, not merely legacy markup or implementation details. Use comparable fixtures for before/after behavior, and relevant output evaluations for AI changes; migrate valid unique assertions to the current owner. Do not weaken safety or skip required tests to claim efficiency.
3. Use the Android planner's currently verified coverage and release eligibility. Never manually demote high-risk files or skip mandatory upgrade tests.
4. Run the smallest relevant local test first. Save coherent changes on the authorized workbranch; use one integrated Android route. Use AGENTS §7 and the live planner for coverage and timing. Test both incorrect admission and unjustified rejection with positive and negative fixtures. The planner preserves unique safety coverage; deferred suites run on the same source after publication. Hand off once under the hard stop in AGENTS §7: no post-trigger status lookup, polling or log/artifact reads. Jari monitors; inspect relevant failed logs and fix the cause only on a new explicit request. If a local browser or shell is not available, report that evidence as unverified.
5. Propose any path-to-tier refinement with matching regression tests, negative tests and evidence that state mutations cannot be misclassified. Keep the mixed `memento-life-app.js` module high until a tested presentation/persistence split exists.
6. Rapporteer relevante werkelijke resultaten en beperkingen; geen dubbele testadministratie of tijdwinst zonder meting.

## Prototypebewijs

**Vóór presentatie, zonder extra workflow.** Volg de opleveringspoort in AGENTS §4. Kies compacte gedragstests en visuele controles die de geraakte journey en behouden contracten werkelijk kunnen falsifiëren. Kies waar nuttig een negatieve controle die een ontbrekende route of verkeerde gerenderde maat echt detecteert. Controleer relevante instap, handeling, resultaat, fout/annulering/undo en terugkeer, inclusief status, focus en viewport; geen herbouw van ongewijzigde bestemmingen, geen productie-CI voor een ontwerp.

- Handmatige controle: leg in het bestaande bewijs bij de referentie de definitieve HTML-SHA-256, werkelijk doorlopen routes en uitkomsten, viewport, bevindingen en relevante beelden vast. Geen claim over niet-geteste routes.
- Bij geautomatiseerde tests en beschikbare shell: gebruik verplicht de bestaande actuele `node scripts/quality-gates.cjs --prototype-run HTML REPORT COMMAND [ARGS...]` op de daadwerkelijke test van precies dat HTML-bestand. Bewaar HTML, REPORT, REPORT.log, testbron, reproduceerbare setup en relevante beelden/manifest samen privé. Voer **vóór presentatie** `node scripts/quality-gates.cjs --prototype-check HTML REPORT` uit. Bij wijziging: nieuwe rapportnaam, hertest geraakte journeys op definitieve HTML; hergebruik uitsluitend aantoonbaar nog toepasselijke deelcontroles. Geen dummycommando, achteraf verzonnen uitvoer of rapport van een eerdere versie.
- Alleen als de omgeving de wrapper daadwerkelijk niet kan uitvoeren: gelijkwaardig werkelijk testbewijs met exacte HTML-SHA-256 vóór/na, ruwe output, exitstatus en testbron; vermeld concrete afwijking. Als ook dat bewijs ontbreekt, NIET GEVERIFIEERD. Een hash, groen commando of screenshot bewijst op zichzelf geen semantische acceptatie; de agent controleert normen én specificatie en herstelt bekende afwijkingen vóór presentatie.


## Workflowtriggers

Geen lokale clone, HTTP-browser of handmatige workflow-dispatch nodig om bestaande CI te starten: commit een expliciet checkpoint op de actieve `work/memento-<versie>`-branch met onderwerp `Review Android knowledge` (of `icons`, `journal`, `fitness`). Dit start de bestaande read-only Visual Review met de bijbehorende core-contracten en 393px-browsertest. Voeg uitsluitend bij een aantoonbaar layout-/interactierisico ` matrix` toe voor 360/393/412/480px. Gewone pushes voeren deze review niet uit; de handmatige modes blijven beschikbaar. Een review is geen kandidaat- of publicatiebewijs. Gebruik de GitHub-connector voor commit en, uitsluitend bij een nieuw expliciet vervolgverzoek na overdracht, relevante runstatus, logs en artifacts; herstart bij gelijke SHA alleen de falende jobs. Geen secrets, release of nieuwe workflow voor deze route.


`Candidate Android <versie>` of workflow-dispatchmodus `candidate` start de toepasselijke kandidaatcontrole (volledig of geverifieerd hergebruik volgens hieronder). Gebruik `Validate integrated Android workpackage <versie>` voor de bestaande niet-release werkpakket-QA indien de actuele workflow dit ondersteunt. Geen extra CI-run voor administratieve documentatie.

## Mindfulness

Expliciet gebruikersbesluit: werkelijk starten, stoppen, laten aflopen en naar de achtergrond brengen van een meditatie horen niet in automatische workflows. Controleer het echte timerverloop bij relevante wijzigingen handmatig, met de app en het scherm zichtbaar; rapporteer dit als handmatig/niet geverifieerd wanneer niet uitgevoerd. Browser-QA behoudt gesimuleerde ontvangst en opslag; native QA behoudt rusttoestand, check-in, journal en reflectie op een duidelijk fictieve afgeronde sessie. Geen wijziging aan productfunctionaliteit, native timerservice of veiligheids-/publicatiepoorten.

## Geïsoleerde testcorrecties

De gewone kandidaatworkflow probeert één eerdere werkelijk gebouwde kandidaat te hergebruiken bij uitsluitend wijzigingen aan expliciet aan één domein toegewezen zelfstandige browser-testbestanden. Herhaal alleen gewijzigde of niet-geslaagde domeinen; hergebruik de APK, browser- en native resultaten uitsluitend na GitHub-job-/bron-/baseline-/artifactverificatie. Shared helpers, workflow, planner, productcode, versie, onbekende bestanden, ontbrekend bewijs of ongeschikte kandidaat houden de volledige route. De lichte core- en bundelcontracten blijven draaien. Geen handmatige groenverklaring; geen recursief hergebruik van gedeeltelijke runs. Bij ongewijzigde SHA uitsluitend de falende job opnieuw starten.

Een expliciete commit `Validate Android tooling <onderwerp>` op de werkbranch gebruikt alleen de bestaande quick-route (core, syntaxis, bundelcontracten), zonder kandidaat-APK, browser-/native matrix of publicatie. Geschikt voor afgebakende CI-tooling, niet als vervanging voor kandidaat-QA bij productwijzigingen.
