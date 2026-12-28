# Werkpakket 0.7.23 — Transacties v01
Basis: Android 0.7.22, 34b79bb15600f18e380634959b31a92c4e810a8b. Expliciet akkoord en publicatieverzoek in chat 28 december 2026: “Ja. Implementeer en publiceer. Behoud je aan de agents md design md en alles wat belangrijk s.”
Bindende referentie: memento-transacties-v01.html (SHA256 76e6368458000ee5d8886b9983b252989fddc03313b450716eb730e67f111db6), overzicht PNG 519a20657a1ee6d94ffd65802d2ac813beb120b2daecfa61f0434cb3d48ea75b, editor PNG 2034edb261a27d83b17fc8a225f7b0cdc6eefa50d4eb695f7d76bad7f723313e.
AGENTS.md 51884b00074fb14980255547d17ca5df4f832bb8 en DESIGN.md ff1853ca140d48873dc11816c998285921be6b59 blijven ongewijzigd.
## Scope en acceptatie
- Compacte daggroepen met categorie-iconen, omschrijving en bedrag horizontaal; één uitklapbaar selectietotaal; zoekveld en typechips; onderste toevoegactie boven werkelijke navigatie.
- Filter- en periodesheets gebruiken bestaande echte selectievelden; annuleren herstelt selectie; periodefilters, rekeningfilters en zoekfunctie blijven werkzaam. Geen wijziging in financiële opslag of berekening.
- Editor met bedrag, bestaande velden, extra details, verdeling, bonnen en bestaande bevestigde verwijderroute; speciale betalingscontrole behouden.
- Eén bronrenderer en layout-eigenaar; oude conflicterende transaction-layoutregels en post-render herordening verwijderd. Thema-tokens en bestaand navigatiesysteem behouden.
## Controle
Broncontroles: JavaScript-syntaxis (V8), CSS-accolades, behoud bestaande transactieveld-ID's en cacheversies. Browserregressies aangepast aan de goedgekeurde interactieroute, met behoud gegevensasserties en nieuwe rijgeometrie-/annuleercontroles. Geen testuitschakeling of workflowwijziging. Lokale repositorycheckout via DNS niet mogelijk; echte browser- en APK-visuele validatie is nog niet uitgevoerd. Dit is geen bewijs dat de gemelde geometriefout op het toestel al is opgelost. Normale releaseworkflow moet alle vereiste checks uitvoeren; publicatie pas als werkelijk bevestigd.
