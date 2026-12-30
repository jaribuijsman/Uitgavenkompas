# WORKPACKAGE 0.7.39 — Memento Protocol

**Autorisatie:** Jari heeft op 30 december 2026 in de reviewchat alle 27 bevindingen (H1–H4, M1–M15, L0–L7) afzonderlijk goedgekeurd en vervolgens implementatie/publicatie opgedragen. Baseline `82a88cef4f0ce1815e695fd4b6fc63deb3b26814` (0.7.38). Werkbranch `work/memento-0.7.39`. Ontwerpwerk elders niet wijzigen.

## Acceptatie (maximaal acht)

1. Permanente bestaande APK-sleutel uitsluitend in afgeschermde ondertekenjob, geen werkbranch- of dependencytoegang; behoud certificaat. Environment/ruleset en onafhankelijke beveiligingsgrens werkelijk geconfigureerd en geverifieerd.
2. Herkenbare privégegevens uit actuele publieke bronnen; historische refs, forks, caches en gevolgen voor releasebewijzen afzonderlijk beoordelen. Geen destructieve history rewrite zonder gecontroleerd plan.
3. Proportionele taakrouter, één normatieve eigenaar, compacte actuele roadmap, actuele Android-contracten, geldige links en skilltriggers; geen extra instructie- of testlagen.
4. Goedgekeurde exacte geanonimiseerde prototypes buiten APK beschikbaar voor agents; onbereikbare bytes expliciet open, niet reconstrueren.
5. SuperDark als enige thema; oude voorkeuren en restores veilig omzetten, andere stijlen en keuze verwijderen zonder gegevensverlies; bestaande schermen behouden.
6. Reproduceerbare dependency-installaties; lockfile werkelijk genereren en verifiëren; bestaande CI-planner niet ongemerkt verzwakken.
7. Release meldt alleen terecht succes; hergebruik aantoonbaar identieke kandidaat, proportioneel visueel bewijs, kleine herstelbare cosmetische afwijkingen registreren.
8. Eén geïntegreerde toepasselijke eindcontrole, behoud bestaande veiligheid en ondertekenidentiteit; publicatie alleen na groene poorten.

## Voortgang

- Baseline/release-run en lege rulesetlijst via GitHub-leestoegang geverifieerd. Werkbranch gemaakt.
- Eerste documentatieconsolidatie: read tiers, één eigenaar, bronrouter, actuele roadmap, skillbeschrijvingen, historische privacyvermeldingen in geselecteerde productdocumenten, actuele Mijn dag-verwijzingen.
- Open: volledige privacy-audit van overige bronnen/refs, signing-/rulesetinstellingen (GitHub-koppeling kan deze niet beheren), signing-workflow en lockfile, SuperDark-bronwijzigingen, referentie-import, visuele en functionele uitvoering. Geen kandidaat of publicatie; geen quality-gate-pass geclaimd.
