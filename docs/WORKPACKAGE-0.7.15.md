# Memento 0.7.15 — vrije dagen

- Opdracht: Jari vraagt directe implementatie en publicatie zonder aparte ontwerpronde, uitsluitend vrije dagen groener maken.
- Basis: gepubliceerde Android 0.7.14, `b961185fdddeb7f9e047b1c60eb4a659a2908fe1`. Geen nieuw rooster of opslagcontract. Datumkiezer gebruikt bestaande `MementoFitnessCore.duty(date)`; alleen code V krijgt een mosgroene achtergrond zolang niet geselecteerd. Vandaag-rand en gouden selectie behouden; aria-label vermeldt vrije dag. Weeknavigatie herberekent markering.
- Cache- en assetversies consistent; pakketversie 0.7.15. Bestaande day-v3-browser uitgebreid met roosterstatus, kleur, weeknavigatie, gouden selectie en ongewijzigde draft/opslag. Bron- en diffcontrole geslaagd; browser/Android CI en fysieke toestelcontrole nog niet uitgevoerd bij dit logmoment.
- Kleine wijzigingen rechtstreeks via GitHub volgens aangepaste AGENTS.md; grote pakketten eventueel via Codex met plan. Geen extra kandidaatbuild: één officiële release met bestaande vereiste controles. Publicatie pas bevestigd na geslaagde workflow.
