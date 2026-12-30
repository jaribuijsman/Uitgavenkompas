# Mijn dag — actueel acceptatiecontract (historische bestandsnaam)

Actieve ontwerpbron: [productbesluiten](product/03_BESLUITEN_EN_ROADMAP.md), de nieuwste goedgekeurde Mijn dag-referenties en de actuele Android-code. V7 vervangt eerdere afwijkende V3–V6-presentatieregels; latere goedgekeurde referenties hebben binnen scope voorrang. Nooit een oudere compositie terugzetten. V7: raster 44 / flexibel / 56+44 px, gecentreerde inhoud, natuurlijke titelafbreking, 4px titel/status, notitie-indicator op menu en aparte leesdialoog; afspraakkaart houdt bestaande preview. Behoud actuele Daglijn- en editorbesluiten.

| Onderdeel | Vereist resultaat |
| --- | --- |
| Afspraakkaart | Zelfde indeling als taken: afvinken, titel met tijd en details eronder, driepuntjes. Alle acties minimaal 44×44 px, ook op 360 px. |
| Takenkaart | Checkbox, titel met details eronder, driepuntjes. Toon de tijd bij geplande taken en de oorspronkelijke datum bij achterstallige taken. |
| Afspraakgroepen | Gepland eerst, daarna Nog open met aantal en oorspronkelijke datum. Lege groepen verborgen; bestaande chronologische volgorde binnen iedere groep behouden. |
| Notitie | Volg de actuele goedgekeurde referentie; volledige tekst bereikbaar zonder overflow. |
| Dagkeuze | Eén dag per scherm; menu/notitie openen verandert scrollbegrenzing of positie niet. |
| V2-editor | Titel met echte microfoon op één rij; tijden naast elkaar; checkbox 23 px in 44 px label. |
| Beheer | Verticaal kaartmenu met Verwijderen voor taken en lokale afspraken. De afspraak-editor behoudt Meer opties met bevestiging en undo. Footer: Annuleren en Opslaan. |
| Invoer | Hele dag schakelt tijden uit zonder conceptwaarden te wissen; notitie vergroten behoudt tekst. |
| Fouten | Ongeldige eindtijd en opslagfout behouden alle conceptinvoer en bestaande opgeslagen gegevens. |
| Veiligheid | Bestaande IDs, opslagvelden, bronnotities, Google read-only en financiële gegevens behouden. |

`tests/day-v3-browser.cjs` controleert de echte app op relevante Android-formaten, korte
hoogte, lege lijst en 43 taken. De test controleert kaartgeometrie én de combinatie
menu → bewerken → sluiten → dag wisselen, inclusief notitie-overlay. Screenshots
en meetrapport blijven ook bij een geslaagde CI-run als artifact beschikbaar.

Vóór publicatie: vergelijk toepasselijke echte Android-beelden volgens AGENTS.md en behoud de bestaande veiligheidsassertions. Fysieke toestelcontrole alleen claimen indien uitgevoerd.

Deze controles verkleinen de kans op herhaling; zij garanderen geen foutloze app.

## Geldige menu- en gegevenscontracten

Het driepuntsmenu blijft een verticale dropdown. Afronden en heropenen lopen via
het afvinkvak. Taken tonen Bewerken, Plan in of Verplaats indien beschikbaar,
Slim opvolgen en Verwijderen. Vandaag en Dupliceren blijven bereikbaar in Taken.
Belangrijk is ook instelbaar via de taakeditor. Lokale afspraken houden Bewerken,
Slim opvolgen en Verwijderen. Google-afspraken houden Slim opvolgen en de link
naar Google Agenda wanneer beschikbaar.
