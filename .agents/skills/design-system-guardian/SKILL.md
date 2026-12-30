---
name: design-system-guardian
description: Maintain Memento tokens, typography, UI consistency and cascade ownership. Use for design or CSS changes; not non-visual maintenance.
---

# Workflow

Use AGENTS.md §0.1 Quality Gates: evidence of the actual affected screens and alternative interactions before design; verify final-state visual evidence before delivery.

**Standaard:** [Memento Android UX-standaard](../../../docs/android-pwa-ux-standaard.md), toegepast op alle tabbladen en schermvarianten. Gebruik Android Developers voor UX-principes en het Memento-designsysteem voor de concrete stijl. Behoud bekende interfacebesluiten; bij onzekerheid in een ontwerp niet stilzwijgend eigen keuzes in productie implementeren.


1. Read AGENTS.md and inspect existing token, base, glass, layout and UI CSS, plus owning JS before writing rules.
2. Identify existing reusable component and cascade owner; prefer consolidation to additional override layers or `!important`.
   - Apply AGENTS.md §4 and Signature §8.4 before reusing a component.
3. State visual invariants and affected states (default, expanded, error, loading, disabled; SuperDark is the sole supported theme).
4. Test actual browser interaction, geometry and horizontal overflow at the required widths. Compare before/after captures on the same content and viewport.
5. For Mijn dag follow the latest approved Mijn dag reference and `docs/mijn-dag-v3-acceptance.md`. Do not claim physical Android verification based on emulation.
6. Deliver scoped diff, screenshots and explicit deviations or limitations.

## Visuele acceptatie is meer dan CSS-syntax

Bij een nieuw goedgekeurd scherm: maak een compacte lijst van de exacte zichtbare states en koppel die aan browserroute en screenshots. Beoordeel maat, onderlinge hiërarchie, tekstafbreking, primaire versus secundaire knoppen, werkelijke filepickers, sticky headers en vaste bottom-nav op scrollposities. Gebruik bestaande stijleigenaren; geen latere overrideketens om een botsende `top`, `width:100%` of translucente achtergrond te maskeren. Controleer de werkelijke berekende cascade. De Android-release-gate kan groen zijn terwijl het ontwerp afwijkt: rapporteer dan AFGEKEURD en volg de acceptatie- en publicatiegrenzen in AGENTS.md.

## Boundaries

Follow repository `AGENTS.md` and higher-priority instructions. Never assume tool access or report tests, GitHub writes, deployments, calendar changes, or app integrations as complete without evidence.
