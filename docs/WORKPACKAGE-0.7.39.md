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
        "Kandidaat 52721412510: 12 van 13 verplichte jobs geslaagd; settings faalde op verwijderde appearance-route. Alleen verouderde teststap en rijgeometrie vervangen door afwezigheids-/SuperDark-assertie; gewijzigde CJS syntactisch geparseerd; definitieve kandidaatcontrole open."
      ]
    },
    "visual": {
      "status": "pending",
      "evidence": [
        "Definitieve kandidaatbeelden moeten nog worden gecontroleerd; geen visuele acceptatie geclaimd"
      ]
    }
  }
}
```

## Afzonderlijke CI-hergebruikverbetering

Jari vraagt op 30 december 2026 de onnodige herhaling van alle jobs na een geïsoleerde testcorrectie structureel te verhelpen. De tweede 0.7.39-kandidaat blijft ongewijzigd; de settings-job is geslaagd. Werkbranch `work/memento-ci-reuse` bevat een afzonderlijke toolingwijziging zonder nieuwe workflow of APK-versie. De nieuwe route kan alleen expliciet toegewezen zelfstandige domeintests hergebruiken; ongewijzigde bron, echte eerdere jobs, baseline en APK worden geverifieerd. De huidige kandidaat kan niet retroactief onder een gewijzigde workflow worden geacht getest. Integratie na 0.7.39-publicatie en gerichte CI-validatie. Geen automatische publicatie uit deze branch.
