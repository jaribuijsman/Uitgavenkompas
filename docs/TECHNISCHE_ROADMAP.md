# Memento — technische roadmap

**Enige actuele technische voortgangsbron.** Android-only. [AGENTS.md](../AGENTS.md) bepaalt bron en werkwijze.

- Bijgewerkt: 30 december 2026.
- Gepubliceerd: [0.7.40](https://github.com/jaribuijsman/Uitgavenkompas/releases/tag/android-v0.7.40), [release-run 52768531777](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52768531777) geslaagd via promotie; releasecommit `e8322ab2f145d5b8063640b0108b58431b49d150`. Voorgaande [0.7.39](https://github.com/jaribuijsman/Uitgavenkompas/releases/tag/android-v0.7.39), [release-run 52724389784](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52724389784).
- Afgerond: [Memento Protocol 0.7.39](WORKPACKAGE-0.7.39.md); overige protocolonderdelen uitgesteld op verzoek.
- CI-efficiëntie: expliciete werkbranch-review via `Review Android <icons|journal|knowledge|fitness> [matrix]` in bestaande Visual Review; standaard 393px, geen handmatige start of lokale browser nodig, gewone pushes slaan uitvoerende jobs over. Eerste automatische [Visual Review 52760970872](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52760970872) op `b6e5630441834164de66a5864ae45ea3f6095dd6` volledig geslaagd (router, core en 393px Knowledge-browser; overige specialist-/historische jobs terecht overgeslagen). Bewijsartifact `knowledge-393` (18244757764). De Android-kandidaat en werkpakket-QA werden niet gestart. De vier toolingbestanden zijn ongewijzigd overgenomen op de vaste Android-branch in `57089de6267d7662398e92862c9f14be9788f0fa`; geen appbron, versie of APK gewijzigd. Zie smart-regression en werkpakket. Bestaande kandidaat-/releasepoorten ongewijzigd. Eerdere toolingverbetering na publicatie. Hergebruik geverifieerde APK en onafhankelijke jobs bij geïsoleerde domeintestcorrecties; [quick-validatie 52724573232](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52724573232) en [releasebranchcontrole 52724801099](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52724801099) geslaagd. Werkelijke eerste end-to-end reparatiepromotie nog niet uitgevoerd. Knowledge-herstelaudit is inmiddels geautoriseerd voor uitvoering en publicatie na groene poorten; zie [werkpakket 0.7.40](WORKPACKAGE-0.7.40.md) op ontwikkelbranch. Definitieve kandidaat [52766811979](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52766811979) geslaagd op `a40d1fd58c58c6812929cd12a6180149fdf450c8`; ondertekende APK 18246843795. Releasepromotie 0.7.40 geslaagd; gepubliceerde release hierboven bevestigd.
- Afgesplitst op expliciet verzoek van Jari (30 december): signing-Environment/rulesets, lokale rooster-/weerinstellingen en volledige privacy-audit/Git-historie, exacte prototype-import en dependency-lockfile. Niet opgelost; aparte toekomstige update. Voorbereide signing-bron blijft terugvindbaar op commit `16965ac974decbe72cacd75e9243d71727a91bdd` (geen productieconfiguratie).
- Goedgekeurde referenties: [productbesluiten](product/03_BESLUITEN_EN_ROADMAP.md), [0.7.38](WORKPACKAGE-0.7.38.md) en eerdere werkpakketten. Alleen geanonimiseerde exacte referenties mogen publiek worden bewaard.

- Operation Clean Slate II (docs-only, 30 december 2026): AGENTS gecomprimeerd van 27067 naar 19223 tekens, secties en bronverwijzingen behouden; aanvullende methodiek via dezelfde acht Memento Skills 1.1.0, privépluginrelease `splugrel_6b35150038e08191b711ccea54148326`, bron teruggelezen. Geen product-, test-, signing- of workflowwijziging; geen APK. Verse-chat-gedragsacceptatie en vergelijkbare doorlooptijdmetingen nog open. GitHub is normatief; plugin onderhoud bij gewijzigde route/methodiek.

## Resterende technische aandachtspunten (geen automatische bouwopdracht)

| Onderwerp | Status |
| --- | --- |
| F3-B2/B3 / AE2-C | Historische globale referentiedekking was onvolledig. Gebruik per actuele route de exacte werkelijk goedgekeurde referentie; controleer de nieuwere privébundels uit deze roadmap en historische workpackages. Fysieke A54/TalkBack niet generiek geverifieerd. |
| F4/F5/F6 / AE2-B | Eerdere afgebakende UI/CSS/moduleverbeteringen zijn historisch bewezen; resterende cascade en gemengde Life/Finance-modules risicogestuurd saneren, geen risicodowngrade. |
| F7-A / AE2-D | Bestaande ADB/CDP/Logcat- en browserroute behouden; fysieke Android- en effectmeting per relevante wijziging nog nodig. Geen parallelle testinfrastructuur zonder aangetoonde meerwaarde. |
| Back-up / Drive | [0.7.33](WORKPACKAGE-0.7.33.md) gepubliceerd; echte account-/toestelrestore uitsluitend met geautoriseerde testdata. Geen schemawijziging door cleanup. |
| Vaste lasten | [0.7.34](WORKPACKAGE-0.7.34.md) gepubliceerd. Behoud Register B en datacontract. |

## Historisch bewijs (alleen indien relevant)

Eerdere werkpakketlogs en bronhistorie blijven beschikbaar; geen oude procedures activeren. [Knowledge 3.0-uitvoering](WORKPACKAGE-0.7.38.md), [Quality Gates en CI 3.0](WORKPACKAGE-0.7.37.md), [Clean Slate](WORKPACKAGE-0.7.36.md), [CI 3.0](WORKPACKAGE-0.7.35.md), [Vaste lasten](WORKPACKAGE-0.7.34.md), [Drive](WORKPACKAGE-0.7.33.md). De eerdere roadmap is een historische tijdsopname in de Git-geschiedenis, geen actuele procedure.
