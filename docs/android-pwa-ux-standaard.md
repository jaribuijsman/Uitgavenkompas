# Memento — Android UX-standaard

Memento is Android-only Capacitor/WebView met native integraties. [DESIGN.md](../DESIGN.md) bepaalt stijl en interactionele identiteit; AGENTS.md bepaalt uitvoering. Android-richtlijnen zijn bron voor ergonomie en systeemgedrag, geen Material-restyle of native herschrijfplicht.

- Controleer concrete platformversie, API-ondersteuning, fallback, permissies en prestaties vóór nieuwe techniek/dependency.
- Werkelijke hitbox ≥44×44 CSS-px, nieuwe primaire bediening bij voorkeur 48×48; leesbaarheid, 200% tekstvergroting waar relevant, focus, labels, contrast (4,5:1 gewone tekst, 3:1 UI-indicatoren waar toepasselijk). Geen essentieel afgekapt bedrag, tijd, eenheid of titel.
- Safe-area, status-/navigatiebalk, uitsparing, keyboard/IME, native chooser, fixed/sticky en laatste scrollactie werkelijk vrij. Geen onzichtbare overlay, ongewenste pointer-events of horizontale overflow. Controleer hit-testing en echt scrollgedrag, niet alleen zichtbaarheidsassertion.
- Systeemterug, focusherstel, semantische velden/status, toegankelijk alternatief voor swipe/drag/long press, reduced motion en haptiekvoorkeur. Gebaarconflicten, onafhankelijk bedienbare tijdgrepen, cancel/undo en opslagfout waar geraakt.
- 393px standaard; 360/411/412/480 en korte viewport bij werkelijk layout-/IME-/toegankelijkheidsrisico. Test relevante lege, lange en gevulde states en echte entry/return. Browseremulatie ≠ Android APK/native ≠ fysiek A54/TalkBack. Kies kleinste betrouwbare bewijslaag.

Primaire bronnen bij relevante nieuwe techniek: [navigatie](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns), [adaptieve layout](https://developer.android.com/design/ui/mobile/guides/layout-and-content/adapt-layout), [toegankelijkheid](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility), [touch](https://developer.android.com/guide/topics/ui/accessibility/apps), [edge-to-edge](https://developer.android.com/develop/ui/views/layout/edge-to-edge), [insets](https://developer.android.com/develop/ui/views/layout/insets).
