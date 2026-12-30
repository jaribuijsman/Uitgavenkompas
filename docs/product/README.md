# Memento — productbronnen in GitHub

**Canonieke bron:** de actuele Android-releasebranch `feature/android-apk` en geautoriseerde Android-doelbranch, volgens [Master AGENTS 2.0](../../AGENTS.md). `main` is historische webroute. Deze map vervangt de vier statische ChatGPT-projectbronnen; AGENTS.md beheert de branchstrategie en leesroute. Bestanden in een chat of ChatGPT-project synchroniseren niet automatisch met GitHub; zij zijn na deze migratie alleen tijdsopnames.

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

**Privacy:** de repository is publiek. Volg de privacygrens in AGENTS.md §5: uitsluitend fictieve fixtures of geanonimiseerde referenties. Geen echte persoonlijke context, roosters, plaatsgegevens, sleutels of tokens committen. Voor vertrouwelijke productnotities moet eerst een aparte private opslagroute worden gekozen.

**Voor gewone ChatGPT-chats:** deze GitHub-bestanden worden niet automatisch als live context geladen. Wanneer een agent Memento herkent, haalt hij zelf de actuele instructies van de Android-branch en passende bronnen op; vraag alleen bij echte ontbrekende toegang of context. Claim geen automatische synchronisatie.

## Bronnen en bewijs

De [technische roadmap](../TECHNISCHE_ROADMAP.md) is de enige operationele voortgangsbron. Testafhankelijke en goedgekeurde referenties blijven in de actieve tree: [Kenniscentrum](../design-review/knowledge-prototype-approved-20261102.html), [Hoofdkwartieren](../design-review/headquarters-approved-20261103.html), [loonperiode](../design-review/salary-period-approved-20261123/index.html), de actieve domeinacceptatiecontracten, icoon-audit en actuele testfixtures. Exacte recent goedgekeurde privéprototypes staan met hash in de roadmap en de relevante werkpakketlogs.

Historische screenshots, logs, afgesloten werkpakketten en oude procesrapporten worden niet opnieuw gearchiveerd in de werkboom. Hun oorspronkelijke bytes en context blijven bereikbaar in de [Git-tree vóór Clean Slate](https://github.com/jaribuijsman/Uitgavenkompas/tree/edf9a14ce529e96e42e9351017b7afdee35f7630/docs). Open die uitsluitend bij een concrete herkomst- of regressievraag. Geen historische momentopname als huidige goedkeuring opvoeren.
