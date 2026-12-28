# Werkpakket 0.7.20 — Startscherm en Mijn dag: scrollherstel

- 28 december 2026: Jari meldt horizontale verschuiving en onnodige verticale scroll op beide schermen op de Galaxy A54 na 0.7.19. Geforceerd stoppen en cache legen helpen niet; overige schermen lijken normaal. Akkoord op gericht technisch herstel; geen afzonderlijk expliciet publicatieverzoek in deze opdracht.
- Releasebasis Android 0.7.19: `a0581a5f7b35f22a171c763386a1d107dbeaab7f`, geslaagde run 52197844227. Geen wijziging in opslag, functies, ontwerpbesluiten, Android-versie, updatekanaal of CI/veiligheidspoorten.

## Oorzaak en begrensde correctie

- Exacte JS/CSS uit debugartifact 18010772273 gecontroleerd tegen Git-blobs. De welkomstcontainer erfde `overflow-y:auto!important` van de PIN-shell, terwijl de inhoud een eigen verticale scroller heeft. Bij fictieve gevulde dag was de documenthoogte 882px op een viewport van 772px. De welkomststaat krijgt een eigen begrensde fixed body en scrollshell; de achterliggende dag blijft gemount en behoudt zijn data. De PIN-staat zelf is niet gewijzigd.
- Weer- en dagcarrousels krijgen inline-size-containment bij de bestaande wrapper en expliciete max-width bij track/panel; geen nieuwe CSS-eigenaar, globale scrollblokkade of wijziging in de swipe-handler.
- `syncDayHeight` gebruikte getBoundingClientRect (visuele pixels) als layout-hoogte. In een doelbewuste geïsoleerde schaalproef van 1.7x met gewijzigde paneelinhoud werd 721px toegewezen voor 424px layouthoogte; na wijziging 424px. Verborgen/ongemeten paneel overschrijft de actieve hoogte niet. De schaalproef bewijst een meetfout, niet dat hetzelfde transformscenario op de fysieke A54 optreedt.
- Asset-URL's en cache-ID consistent bijgewerkt; worker-lifecycle niet gewijzigd. Versienummer blijft 0.7.19 totdat de definitieve release wordt geautoriseerd.

## Acceptatie en bewijs

- Lokaal met exacte APK-assets in inline Chromium-fixture, geïsoleerde fictieve data, offline en mock-opslag; geen fysieke Android, echte WebView of volledige HTTPS-apprun. Voorheen 882/772px documenthoogte en 721/424px in schaalproef; na correctie document 772/772 en 424/424. Een extra korte 393x480-proef toonde nog root-scroll; na fixed body gecorrigeerd.
- Geslaagd 360x700, 393x772, 412x852, 393x480: startgeometrie, beide weerkaarten via de bestaande bediening, quote openen/sluiten, zichtbare footer, drie dagen via de bestaande knoppen, geselecteerde paneelhoogte na schaal/resize, geen JS-pageerrors. JS-syntax geslaagd. Testfixture geeft terecht read-only opslagwaarschuwing; geen echte opslag- of native bevestiging. Dit is geen volledige appjourney of bewijs dat de gemelde toestelregressie definitief weg is.
- Bestaande day-v3-browser-suite uitgebreid met document- en carrouselgeometrie van de startstaat, verkorte viewport en een layout-hoogteregressie met herstel van test-DOM. Geen bestaande asserties verzwakt. Volledige CI/Android-releasecontrole en fysieke A54 nog NIET GEVERIFIEERD.
- Volgende actie: expliciete publicatieautorisatie; definitieve versie eenmaal verhogen en normale releasecontrole gebruiken. Na installatie verifiëren op het echte toestel, inclusief terugkeer naar Mijn dag, verticaal scroll-einde en horizontaal vegen. Als oorspronkelijke afwijking aanhoudt, native WebView-diagnostiek (layout/visual viewport, scrollafmetingen en actieve DOM) in plaats van onbewezen verdere styling.

## Publicatiebesluit

- Jari: “Publicatieakkoord”, 28 december 2026. Definitieve versie 0.7.20, één reguliere release op feature/android-apk. De eerder gemelde ontbrekende fysieke verificatie blijft open. Geen wijzigingen aan releasecontroles; publicatie pas bij succesvolle workflow.
