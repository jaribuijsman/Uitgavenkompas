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


### Open ontwerpacceptatie — Boodschappen v03
0.7.48 is gepubliceerd met een expliciete eenmalige visuele uitzondering. Volledige pariteit met het goedgekeurde prototype (SHA-256 127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970) en fysiek toestelgedrag blijven ongeverifieerd. Registreer geanonimiseerde referentie-PNG's, identieke fixtures en echte bundelcaptures voor de acht states. Geen stilzwijgende voortzetting van de uitzondering. Drempels 5% globaal en 25% per 8×8-tegel empirisch valideren; semantische ontwerpcontrole behouden.

### Maintenance — open werk, gefaseerd
Gebruikersbesluit 31-12-2026: actuele testbasis vóór iedere implementatie, bindend in AGENTS §5. Vereenvoudig zonder verlies van actuele veiligheidsdekking. Eerst reproduceerbare ontwikkel-/testomgeving en nulmeting; daarna consumenten- en testsanering, één kleine feedbackroute, herontwerp Quality Gates en planner/workflowconsolidatie, deep modules voor gemengde Life/Finance-eigenaars, en validatie van de live bronroute van Memento Skills met toepasselijke Matt Pocock-methodieken. Elke fase afzonderlijk toetsbaar; geen APK voor docs/tooling-only, geen big-bang-herschrijving of nieuwe release zonder toepasselijke bewijsvoering. Concrete uitvoeringsscope en mijlpalen uit de maintenance-audit; technische uitvoering nog open.

**Fase 0/1 — eerste onderhoudssnede (31-12-2026):** uitgangsbron `39eaed66ad6e7a937d79f0469782f0e06995a5bd`. Actuele tree bevat drie workflows, 13 scripts en 99 testbestanden incl. helpers/fixtures; geen lockfile of geneste AGENTS. De bestaande release- en werkpakketroute gebruikten deels pas in de bundeltest getoetste gate-/publicatiecontracten. Die broncontracten zijn naar de bestaande vroege Quality Gate-suite gemigreerd, inclusief unieke retentie-, signing-, native- en hergebruikasserties; geen wijziging aan uitvoerbare product-/veiligheidslogica. De oude `gate.template()`-aanroep is lokaal rood gereproduceerd met de actuele exacte gateblob `24741a59d4e3a48719ad0195bc75f691c9676e12`; vijf huidige manifest-/retentieasserties groen op dezelfde blob met synthetische fixture. De nieuwe werkpakket-planvoorwaarde is statisch rood op de oude YAML en groen op de kandidaat. Volledige broncheckout, browserfeedback, echte grocery-fixture-uitvoering in de nieuwe omgeving, lockfile, representatieve tijdnulmeting en volledige CI-acceptatie blijven open. GitHub Actions is bewijsbron voor tooling-QA; een branchcheckpoint is geen geslaagde test of integratie. Geen APK-release voor deze snede.
