# Boodschappen v03 — gericht herstel (beoogd 0.7.47)

Status: gedeeltelijk geïmplementeerd; niet releasegereed. Geen Full Release geautoriseerd; Quick alleen indien planner toestaat.

- Referentie: Memento-Boodschappen-v03.html, SHA-256 `127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970`.
- Gepubliceerde baseline: android-v0.7.46 / `2b558703561b5f28f9ec7bf2f94ff8dc51a4b733`; geslaagde release-run 52946791557, APK-checksum geverifieerd. Native versiegebonden bundel en uitgeschakelde PWA-worker gecontroleerd.
- Oorzaak deelafwijking: twee legacy native CSS-regels winnen van de gedeelde kaartstijl. Correctie `b95e32f7edc462f2934f3a4b8c69de212f1d4b95` verwijdert alleen die twee regels. Geen wijziging aan data, markup of handlers.
- Componentcontrole met exact prototype en CSS uit APK in laadvolgorde, 360/393/411 px: vóór 48–49 px, na 50 px; padding 2px 3px 2px 0px, gap 3px, titelregel 17,92 px, titelbediening 44 px. Geen volledige runtime- of interactietest. CI-boodschappenscreenshot bevatte geen gevulde lijst. De visuele winst is beperkt; volledige toestelklacht niet bewezen opgelost. Fysieke toestelversie en screenshot ontbreken.
- Planner: native experience CSS is geen toegestane lokale kleurwijziging; Quick niet toegestaan. Geen release gestart, geen receipt met groen bewijs aangemaakt. Versienummer niet verhoogd zolang kandidaat niet gereed is.
- Vervolg: vergelijk gevulde lijst op feitelijk toestel en volledige gegenereerde app, voer relevante regressie-/visuele controles uit, sluit resterende afwijkingen binnen goedgekeurde scope. Full Release alleen na expliciete autorisatie. Geen nieuw ontwerp.
