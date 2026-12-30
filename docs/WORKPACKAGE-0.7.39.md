# WORKPACKAGE 0.7.39 — Memento Protocol (afgebakende release)

**Autorisatie:** Jari geeft op 30 december 2026 expliciet opdracht 0.7.39 te publiceren zonder de nieuwe signing-Environment en andere niet uitvoerbare onderdelen. De goedgekeurde 27 reviewbesluiten blijven bestaan; de resterende veiligheid/privacymigratie, prototype-import en lockfile gaan naar een apart toekomstig pakket. Baseline `82a88cef4f0ce1815e695fd4b6fc63deb3b26814` (0.7.38). Bestaande ondertekensleutel, release-identiteit en verificaties blijven ongewijzigd.

## Scope en acceptatie

1. AGENTS, DESIGN, Signature, bestaande skills, verwijzingen en roadmap gericht consolideren; proportionele lees-/testregels; geen extra workflows.
2. Aangetroffen persoonlijke waarden uit geselecteerde productdocumentatie verwijderen; geen claim van volledige privacyverwijdering.
3. SuperDark als enige materiaal; bestaande SuperDark-tokens en vormgeving behouden; oude keuzeroute uit beide settings; oude voorkeuren en backup-extras normaliseren; oude deep links veilig terug naar instellingen.
4. Bestaande screenshots-/QA-matrix en testasserties aanpassen naar het ene werkelijk ondersteunde thema; behouden veiligheids-, opslag-, financiële, upgrade- en native controles.
5. Bestaande signing-route uit 0.7.38 behouden; publicatie bevestigt dezelfde releasecommit en APK-bytes bij bestaande release en verifieert de APK na publicatie.
6. Definitieve versie 0.7.39, cache- en assetversies consistent, één geïntegreerde kandidaatcontrole; promotie zonder rebuild uitsluitend bij volledig geldig bewijs.

## Uitstel (geen voltooiingsclaim)

- H2/H4: nieuwe signing-job/Environment en rulesets; bronvoorbereiding op `16965ac974decbe72cacd75e9243d71727a91bdd` in Git-geschiedenis, uit deze release verwijderd. Geen secrets gewijzigd.
- H1: volledige privacy-audit, hardcoded persoonlijke rooster-/weerwaarden naar lokale instellingen, Git-historie/forks/caches apart.
- M4: geanonimiseerde exacte goedgekeurde referenties naar GitHub zodra bytes bereikbaar.
- L7: reproduceerbare lockfile genereren zodra npm-netwerk beschikbaar.
- L6: persoonlijke ChatGPT-instructies afzonderlijk door gebruiker aanpassen indien gewenst.
- Overblijvende globale link-/consumentaudit en verdere consolidatie niet als afgerond markeren.

## Broncontrole vóór kandidaat

Bestaande releasebasis 0.7.38 en huidige releasebranch bevestigd. Vorige vier commits bevatten de documentatieconsolidatie, eerste privacyredactie, SuperDark-bron en voorbereide signing-scheiding. De laatste is nu expliciet uitgesteld: de werkende oude ondertekenroute en bijbehorende testcontracten zijn hersteld; uitsluitend de publicatie-uitkomstcontrole blijft aangepast. De nieuwe versie bevat geen nieuwe secretnaam of Environment-afhankelijkheid. De bestaande QA-matrix doorloopt alleen SuperDark in plaats van drie thema's; geen verlies van bestaande actuele veiligheidsroutes. Eerder uitgevoerde geïsoleerde theme-initialisatiecontrole (zes scenario's) blijft op de ongewijzigde settings-bron toepasselijk. Geïntegreerde CI en daadwerkelijke visuele beoordeling volgen; geen geslaagde CI of fysieke Android-controle geclaimd.

Gerichte controles in deze ronde: zeven exacte JS/CJS bronnen syntactisch geparseerd; vijf geïsoleerde thema-migraties opnieuw uitgevoerd met mock-DOM/storage; zes cacheverwijzingen in HTML en worker exact gelijk; QA-matrix uitvoer 76 actuele schermkeys (was 228). Bestaande signing-secretreferenties en certificaatvergelijking statisch behouden. Geen lokale browser-/APK-uitvoering: GitHub CI is de daadwerkelijke geïntegreerde controle.

## Herstel settings-QA

Kandidaat [52721412510](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52721412510): 12/13 verplichte jobs groen. Settings-job 163168001382 faalt op locator `#mementoSettingsLife [data-ms-target=appearance]` in tests/memento-assistant-browser.cjs:101. Deze route is bewust verwijderd door de SuperDark-keuze. De test controleert voortaan afwezigheid van oude bediening en het actieve SuperDark-thema. De bestaande back-up-, privacy-, prullenbak-, assistent-, salaris- en native settings-controles blijven ongewijzigd. Geen productcode aangepast; syntaxiscontrole in V8 geslaagd. Een herhaling van de oude job zou de oude bron opnieuw uitvoeren. Het bestaande bronbindingscontract vereist een nieuwe kandidaat met de gecorrigeerde test; geen uitzondering of workflowwijziging. Definitieve CI en visuele acceptatie nog open.

## Finale kandidaatacceptatie

- Kandidaat [52722745283](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52722745283), head `56ebf6ea38841ceea8c1272b51199e716a4c6c6a`, alle dertien verplichte jobs geslaagd.
- APK-artifact 18228832871: lokaal gedownload, ZIP-CRC en SHA-256 `01db510108eeeb0d4d2350ecbfb15b2caf23266dfa0f3f1468bca73bb5253a26` bevestigd. Kandidaat-tree `5fe52527f927e61b4318f687752b305e613d5d96`, baseline en versie overeenkomend. Previewlog bevestigt v2/v3 signing en bestaande certificate SHA-256 `3ed8becbc117849acbbd2b7ab08e244fe79f1be04592340955dc734f131fe857`.
- Visueel daadwerkelijk 19 gepaarde primaire hoofdschermen (bestaande SuperDark) en zeven settings-schermen bekeken, inclusief Leven/Financiën, back-up, privacy, prullenbak, persoonlijke instellingen en salaris. Beoogde verwijdering van Weergave zichtbaar; geen nieuwe materiële afwijking in deze beperkte scope. Geen claim van fysieke A54-installatie of afronding aparte Knowledge-herstelaudit.
- Nieuwe structurele CI-hergebruikroute wordt afzonderlijk voorbereid op `work/memento-ci-reuse`; niet vermengd met deze geteste kandidaat. Publicatie uitsluitend promotie bestaande APK zonder rebuild.

```quality-gate
{
  "schema": 1,
  "version": "0.7.39",
  "baseline": "82a88cef4f0ce1815e695fd4b6fc63deb3b26814",
  "sourceCommit": "577e0e63cfaa1fac01e2afecce324dec603c3138",
  "scope": "SuperDark, instructieconsolidatie, gedeeltelijke privacyredactie en betrouwbare release-uitkomstcontrole; signingmigratie, volledige privacy, referentie-import en lockfile uitgesteld",
  "authorization": "Expliciete opdracht Jari 30 december 2026: publiceer deze update zonder nieuwe beveiligde ondertekenomgeving en overige onbereikbare onderdelen",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Tweede broncontrole in dit werkpakket: scope, legacy signing, thema-consumenten, cachebinding, bestaande QA en resterende risico's Settings-log en actuele renderer vergeleken; uitsluitend achterhaalde thema-asserties vervangen, overige instellingenasserties behouden."
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "Baseline en branch bevestigd; actuele AGENTS, DESIGN, release-guardian, smart-regression, planner, bestaande workflow en gewijzigde bron/testbestanden geraadpleegd"
      ]
    },
    "design": {
      "status": "not-applicable",
      "evidence": [
        "Expliciete keuze: bestaande SuperDark behouden, twee thema's en hun keuze verwijderen; geen nieuwe ontwerprichting of nieuwe editor"
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "Gerichte bron- en syntaxiscontrole, vijf mock-migraties, cachekoppelingen en uitgevoerde screenshotmatrix in werkpakket; echte eind-CI volgt",
        "Kandidaat 52721412510: 12 van 13 verplichte jobs geslaagd; settings faalde op verwijderde appearance-route. Alleen verouderde teststap en rijgeometrie vervangen door afwezigheids-/SuperDark-assertie; gewijzigde CJS syntactisch geparseerd; definitieve kandidaatcontrole open.",
        "Kandidaat 52722745283: alle 13 verplichte jobs geslaagd, inclusief herstelde settings-job. Gedownload artifact 18228832871, ZIP-CRC, exacte kandidaat-tree, versie/baseline en APK-SHA256 gecontroleerd. Previewlog bevestigt bestaande ondertekenidentiteit."
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Werkelijk bekeken 19 gepaarde hoofdschermen op 393px in bestaande SuperDark (artifacts 18224095418 en 18229566766) en zeven gepaarde settings-schermen (18224110410 en 18227834675). Bestaande composities behouden, Weergave/themakeuze verwijderd, overige instellingen aanwezig. Geen nieuwe materiële afwijking in beoordeelde scope. Fysiek A54 niet geverifieerd; afzonderlijke Knowledge-herstelaudit valt buiten deze release."
      ]
    }
  }
}
```

## Publicatie en afzonderlijke CI-toolingfix

0.7.39 daadwerkelijk gepubliceerd via [release-run 52724389784](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52724389784): plan en publish geslaagd, preview/browser/domain/native overgeslagen wegens promotie van de volledig groene kandidaat. GitHub-releaseassetdigest gelijk aan de lokaal geverifieerde APK-SHA256. Geen extra APK-build.

Op verzoek van Jari is de structurele inefficiëntie afzonderlijk opgelost in de bestaande Android-workflow. `scripts/android-ci-reuse.cjs` verifieert voor expliciet toegewezen zelfstandige domeintestwijzigingen de eerdere werkelijke jobresultaten, exacte productbron, baseline, versie en APK-artifact; herhaalt alleen geraakte of niet-geslaagde domeinen; behoudt lichte core/bundelcontracten. Onbekende/shared/product/workflowwijzigingen of ontbrekende eerdere bewijsstukken volgen de volledige route. Release revalideert bron, vorige en nieuwe jobresultaten en APK-hash, zonder gewijzigde promotie- of certificaatgrens voor normale kandidaten. Pure selectie opnieuw uitgevoerd op echte jobgegevens uit 52721412510 en exacte diff naar 56ebf6e: uitsluitend settings geselecteerd. Bestaande plannerregressie uitgebreid met negatieve gevallen. [Gerichte quick-toolingcontrole 52724573232](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52724573232) groen; geen browser/native/Gradle gestart. Eerste werkelijke end-to-end repair-run en promotie blijven niet geverifieerd; geen extra release uitsluitend om tooling te testen. Geen nieuwe APK-versie of productcode.

## Documentatienacontrole — na publicatie

Op verzoek van Jari is de actuele instructiebasis verder geconsolideerd zonder product-, test- of workflowwijzigingen. Foutieve §0.4-verwijzing, achtergebleven Knowledge-roadmapanker, cirkelverwijzing over checkboxmaat, oude branch-/upload-/PWA-teksten, screenshotvraag en inconsistenties rondom geïsoleerde testcorrecties hersteld. De actieve roadmap verwijst alleen naar de geverifieerde 0.7.39-releasebasis. Eén normatieve eigenaar per geraakte procedure; historische bewijsclaims hierboven blijven intact. Geen APK-build of regressie voor deze documentatiecorrecties. CI-hergebruik is gericht getest, eerste werkelijke end-to-end reparatiepromotie blijft open. Signing/rulesets, resterende privacy, exacte prototype-import en lockfile blijven afzonderlijk uitgesteld. Onafhankelijke technische plannerbeveiliging is geen tekstcorrectie en blijft open.
