# Boodschappen v03 — gericht herstel · 0.7.47

Status: gerichte correctie en visuele preflight voltooid; native QA-startschermherstel voorbereid en gesimuleerd; geautoriseerde Full Release, volledige automatische controles vóór publicatie. Geen nieuw ontwerp of wijziging van gebruikersgegevens.

Bewijs en beperkingen staan hieronder. De lokale Chromium-controle is geen fysieke Android- of opslagtest. Jari monitort GitHub na overdracht.

```quality-gate
{
  "schema": 2,
  "version": "0.7.47",
  "baseline": "2b558703561b5f28f9ec7bf2f94ff8dc51a4b733",
  "sourceCommit": "2cc4e1b128ac2398ec2e889f5b6215674feaeed1",
  "scope": "Boodschappen v03, correctie van kaartgeometrie en winkelmodus-typografie; bestaande acties, gegevens en navigatie behouden; gerichte regressietest, versie en cacheverwijzing.; herstel van uitsluitend native QA startschermovergang na CDP-timeout, zonder productcode of publicatiepoorten te wijzigen.",
  "authorization": "Jari, 31 december 2026: Gebruik mijn eerder aangeleverde screenshot van Boodschappen. Rond het herstel en de noodzakelijke visuele controles af. Indien Quick Release niet is toegestaan, autoriseer ik voor deze specifieke correctie een Full Release. Jari, 31 december 2026: onderzoek release-run 52953603870 en herstel tevens onderliggende verouderde of gebrekkige workflowtests.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Twee afzonderlijke zelfcontroles: normen/eigenaarschap (twee native CSS-overrides verwijderd; één gedeelde stategebonden stijl; bronblobs en index/CORE gelijk; geen opslag- of handlerwijzigingen) en specificatie (exacte v03 na scripts vergeleken met gevulde APK-rendering en geleverd toestelscherm; maten en tikvlakken getest). Aanvullende afzonderlijke normen-/specificatiecontrole van GitHub-diff 2cc4e1b: uitsluitend native QA-script, bestaande helper en bijbehorende test; actuele startschermhandler, PIN-/foreground-gate en WebView-targetidentiteit gecontroleerd. De klik wordt niet herhaald op hetzelfde target; een nieuwe actie is alleen mogelijk na bewezen vervanging van het target en actuele open toestand. Geen verandering aan meditatie-, opslag-, veiligheids- of publicatieasserties."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "Baseline android-v0.7.46 = 2b558703561b5f28f9ec7bf2f94ff8dc51a4b733, geslaagde release-run 52946791557; APK-checksum gecontroleerd, bundle bevat native CSS als laatste stylesheet en versie 0.7.46; serviceworker wordt uitgeschakeld. Nieuwe CSS Git-blobs ecd4957e6b8a516d4fd4fb69b941958129adebbe en e45f86b34a02c1e01d792bc802f0c0a46d6a9a28 zijn byte-identiek met lokaal geteste correcties.",
      "Gerichte Chromium-rendering op 360/393/411/480px met daadwerkelijke APK-markup, scripts en cascade en fictieve gevulde dataset; compacte rijen 50px; geen horizontale overloop in geteste rijen; minimaal 44px aanraakvlakken titel, checkbox, menu. Hit-testing 360/393px, openen/sluiten menu, winkelmodus heen/terug, Voorraad/Producten/Aankopen en terug naar Mijn lijst; geen JS-pageerrors. Browsernavigatie naar lokale appbestanden is geblokkeerd door omgeving, dus lokale assets inline en tijdelijke opslagshim, leesmodus. Geen echte opslag- of APK-installatietest.",
      "Volledige diff gecontroleerd: alleen twee CSS-bestanden, versie, index/CORE-cacheversie, gerichte toevoeging bestaande browser-test en werkpakket; life-app.js ongewijzigd. Bestaande projectcontractwijzigingen op basisbranch behouden. Gelijktijdige, onafhankelijke MCP-conceptdocumentatie f1c8632f integraal en zonder runtimewijziging behouden via merge; CSS-bewijs blijft byte-identiek. Plannerregels sluiten native CSS en geometriewijzigingen uit van Quick. Design acceptance schema 2 bevat geen AFGEKEURD. Definitieve Android CI, opslag, native, build en signing blijven verplicht voorafgaand aan publicatie. Nieuwe CI-regressietest nog niet uitgevoerd door GitHub.",
      "Release 52953603870: plan, ondertekende APK, vier browserformaten, vijf domeinen en native platform geslaagd; mindfulness faalde vóór de meditatie bij CDP-timeout op #ms-continue. Native failure artifact 18325203097 toont nog open Doorgaan op de voorgrond, app-logcat bevat destroyed WebView. Actuele knop en handler bestaan; geen verouderde functionele test verwijderd.",
      "Nieuwe source 2cc4e1b128ac2398ec2e889f5b6215674feaeed1: 14 gesimuleerde positieve/negatieve herstelgevallen werkelijk uitgevoerd in JavaScript (correcte sluiting, vervangen target, geen herhaling op hetzelfde target, begrensd herstel, ongeldige toestand en blijvende fout); alle drie gewijzigde CJS-bestanden gecompileerd met Function-parser. GitHub-diff bevestigt uitsluitend scripts/test-android-native.cjs, tests/helpers/android-native-evidence.cjs en tests/android-native-evidence.test.cjs. Geen echte emulator beschikbaar in deze sessie; nieuwe Node-suite en native end-to-end blijven verplicht in Full Release. Laatst gepubliceerde baseline android-v0.7.46 blijft onveranderd. Visueel bewijs voor Boodschappen blijft toepasselijk omdat productbron en visuele tests ongewijzigd zijn."
    ]
  },
  "visual": {
    "status": "pass",
    "evidence": [
      "Exacte referentie Memento-Boodschappen-v03.html SHA256 127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970 werkelijk gerenderd; lokale vergelijking met originele APK en definitieve gewijzigde CSS. Compact: 50px, padding 2px 3px 2px 0px, gap 3px, titel 14px/17.92px. Winkelmodus: titel 20px/25.6px, verticale padding 16px, terugkeer naar compact 14px; titel groeit mee, 360/393/411/480px.",
      "Privébeeld toestel aangeleverd, vergeleken met v03 en oorspronkelijke APK; vlakke lijststijl is reeds aanwezig, overige zichtbare verschillen in toolbar en bovenliggende bediening blijven buiten kaartscope. Geen nieuwe afgeronde losse kaarten of herontwerp; bestaande rijmenu's, categoriegroepen, voorraad- en aankoopfuncties behouden. Lokale bewijsbeelden qa046/verified-list-393.png, qa046/verified-shop-393.png en final-check.log. Visueel bewijs geldt voor kaartcorrectie in browser met echte APK-assets; fysieke toestelinstallatie en daadwerkelijke appversie op toestel zijn niet geverifieerd. Volledige CI controleert de nieuw gegenereerde bundel voor publicatie."
    ]
  }
}
```
