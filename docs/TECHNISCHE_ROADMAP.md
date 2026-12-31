# Memento — technische roadmap

Openstaande werkzaamheden; geen automatische bouwopdracht. GitHub Releases en Actions zijn bron voor publicatie en tests.

| Onderwerp | Open werk / grens |
| --- | --- |
| Quick Release | Eerste machinebegrensde functionele UI-klasse (disclosure-beginstand) en compacte receipts geïmplementeerd; eerste daadwerkelijke Quick-publicatie en nacontrole nog te bewijzen. Andere functionele UI alleen na aantoonbare scheiding. |
| Signing / rulesets | Afzonderlijk uitgestelde Environment/ruleset-migratie; geen wijziging aan bestaande sleutel of rechten. |
| Privacy | Lokale rooster-/weerinstellingen, volledige privacy-audit incl. geschiedenis/forks/caches afzonderlijk; geen history rewrite zonder aparte autorisatie. |
| Exacte referenties | Alleen geanonimiseerde werkelijk goedgekeurde referenties importeren wanneer bytes toegankelijk zijn; private bundels privé. |
| Dependencies | Reproduceerbare lockfile genereren wanneer npm-netwerk beschikbaar. |
| CI / architectuur | Gemengde Life/Finance-modules en cascade risicogestuurd saneren; eerste geïsoleerde testcorrectiepromotie en verse Work-gedragsacceptatie/effectmeting open. |
| Financiële semantiek | Automatische schrijfacties voor salarisdatum/afsluiting in bron bevestigd; tegen handmatige salarisbevestiging en afsluitkeuze toetsen. Creditcardmodel aanpassen aan betaalwijze/verplichting pas met behoud van historie en geldsemantiek. |
| Fysiek toestel | Relevante A54/TalkBack/IME, echte cloudaccount-restore met geautoriseerde testdata en effectmeting; browser/emulator is geen fysiek bewijs. |


### Open releaseblokkade — Boodschappen v03
0.7.47 wijkt materieel af van goedgekeurd prototype (SHA-256 127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970). Herstel de volledige compacte compositie en afzonderlijke schermvullende winkelmodus (filter, voortgang, tijdelijke selectie, afronding/voorraadkeuze, veilige eenmalige opslag), plus voorraad, producten, aankopen, bulk en details. Registreer geanonimiseerde referentie-PNG's uit exact goedgekeurde bron, identieke fixtures en echte bundelcaptures voor alle acht states. Geen visuele release zolang bewijs ontbreekt of afwijkt. Geen persoonsgegevens in Git. Drempels 5% globaal en 25% per 8×8-tegel zijn voorlopige technische bovengrenzen, geen vervanging van semantische ontwerpcontrole.
