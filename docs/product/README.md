# Memento — productbronnen in GitHub

**Canonieke bron:** de actuele Android-releasebranch `feature/android-apk` en geautoriseerde Android-doelbranch, volgens [Master AGENTS 2.0](../../AGENTS.md). `main` is historische webroute. Deze map vervangt de vier statische ChatGPT-projectbronnen. Bestanden in een chat of ChatGPT-project synchroniseren niet automatisch met GitHub; zij zijn na deze migratie alleen tijdsopnames.

| Document | Autoriteit | Onderhoud |
| --- | --- | --- |
| [01_MASTERPLAN.md](01_MASTERPLAN.md) | Blijvende productprincipes, architectuurcontext en kerncontracten | Alleen bij fundamenteel nieuw of gewijzigd productprincipe |
| [02_DESIGN_SYSTEM.md](02_DESIGN_SYSTEM.md) | Visuele identiteit, goedgekeurde schermopbouw en ontwerpregels | Bij expliciet goedgekeurde ontwerpwijziging |
| [03_BESLUITEN_EN_ROADMAP.md](03_BESLUITEN_EN_ROADMAP.md) | Laatst goedgekeurde keuzes, voortgang en openstaande beslissingen | Bij materieel productbesluit / aantoonbaar nieuwe status |
| [04_HISTORISCHE_BESLUITENAUDIT.md](04_HISTORISCHE_BESLUITENAUDIT.md) | Alleen historisch archief met beperkingen van eerdere audit | Niet herschrijven om actuele code of testuitkomst te suggereren |

## Autonome werkvolgorde

Volg de taakrouter in [AGENTS.md §0 en §6](../../AGENTS.md). De agent selecteert zelf relevante productpassages, Signature, DESIGN.md, skills, referenties en code; Jari hoeft geen bronnen te noemen. 01 is productdoel, 02 Signature en schermcontracten, 03 actuele productbesluiten, 04 uitsluitend historie. Ontwerp is geen bouwopdracht; leg materiële nieuwe besluiten in 03 vast, behoud exacte goedgekeurde referenties en bewaar voortgang in technische roadmap/actief werkpakket. Geen tweede controle- of overdrachtprocedure.

## Conflicten en migratiegrens

Prioriteit: actuele expliciete gebruikerskeuze voor gewenste werking; actuele code + geslaagde tests voor feitelijke werking; `AGENTS.md` en skills voor technische procedure; deze documenten voor productcontext en historie. Een verlopen implementatieclaim in een document wordt **niet** automatisch een waarheidsclaim.

De documenten zijn geïmporteerd uit de aangeleverde bestanden (01 en 03: versie 2.0, 02: versie 1.0, 04: historische audit). Eerdere zinnen over het handmatig opnieuw uploaden naar ChatGPT-projectbestanden zijn **verouderde migratie-instructies**: onderhoud vanaf nu de GitHub-bestanden. De audit van oktober blijft historisch, inclusief het destijds genoemde oude `main`-SHA.

**Privacy:** de repository is publiek. Geen persoonlijke echte transacties, identificeerbare medische aantekeningen, adressen, sleutels, tokens of andere vertrouwelijke documenten committen. Voor vertrouwelijke productnotities moet eerst een aparte private opslagroute worden gekozen.

**Voor gewone ChatGPT-chats:** deze GitHub-bestanden worden niet automatisch als live context geladen. Wanneer een agent Memento herkent, haalt hij zelf de actuele instructies van de Android-branch en passende bronnen op; vraag alleen bij echte ontbrekende toegang of context. Claim geen automatische synchronisatie.

## Gericht navigeren door technische documentatie en bewijs (D1)

Deze bestaande router is het vertrekpunt; lees geen compleet bewijsarchief voor een gewone wijziging. De enige operationele technische voortgangsbron blijft [TECHNISCHE_ROADMAP.md](../TECHNISCHE_ROADMAP.md). Een historisch eindrapport of screenshot bepaalt niet automatisch de actuele werking of ontwerpgoedkeuring.

| Categorie | Bronnen | Gebruik / behoud |
|---|---|---|
| Normatief voor de betrokken scope | Actuele `AGENTS.md`, deze productrouter en relevante 01/02/03; Android-PWA-standaard, actieve acceptatiecontracten en actuele code/tests | Lees uitsluitend de geraakte scope. `04_HISTORISCHE_BESLUITENAUDIT.md` blijft historisch. De technische roadmap vervangt historische cleanup-statuslijsten. |
| Testafhankelijk en versiegebonden | `docs/design-review/knowledge-prototype-approved-20261102.html` (Git-blob `193a7573ec6aedebb8aaba9cd07af29e5d512410`), bijbehorend acceptatiecontract; `docs/mijn-dag-v3-acceptance.md`, `docs/taken-v4-acceptance.md`; `docs/icon-audit.html`, `docs/icon-sticker-sheet.svg` | Niet verplaatsen/verwijderen op bestandenaantal. KC-HTML wordt werkelijk geladen/gehasht door de workspace-/paritytests; icoon-audit door illustrative-icons-browser, sticker-sheet wordt gegenereerd door de bestaande helper. Tekstcontracten zijn geen fictieve HTML-prototypes. |
| Historisch bewijs / tijdsopnames | `docs/masterplan-implementation.md`, `docs/masterplan-final-report.md`, `docs/masterplan-evidence/**`, `docs/cleanup-audit-20261031.md`, `docs/visual-audit-20261029.md`, oudere design-review- en domeinbewijsfolders | Alleen openen bij een concrete herkomst-/regressievraag. Oorspronkelijke bewijzen en hashes blijven behouden; oude geslaagd-/omgevingclaims gelden voor hun genoemde datum/commit. |
| Actueel taakgebonden uitvoerbewijs | Geselecteerde F4/F5/F6-bewijzen in `docs/design-review/`, gekoppeld vanuit de technische roadmap en PR's | Alleen raadplegen voor die vergelijking. Een auditbeeld is geen goedgekeurde nieuwe referentie; privacyveilige fixtures en broncommit blijven leidend. |

Referentieonderzoek voor D1: code-/workflowverwijzingen plus bestaande Markdown-links gecontroleerd voordat archivering/verwijdering is overwogen. **Niets gearchiveerd of verwijderd:** de dossiers hebben nog herkomst-, acceptatie- of testwaarde. De winst is een duidelijke leesroute en één actuele statusbron, geen onbewezen claim over runtime, agenttijd of repositorygrootte.
