---
name: "Memento Signature 2.0"
description: "Warm, forest-green Android-only personal life-management design system with sage, moss, and refined gold accents."
---

## Overview

Memento Signature 2.0 is a calm, personal Android-only companion for life and finance management (*Reflect · Refine · Conquer*). Designed primarily for one-handed operation on a 393 CSS-px viewport (Samsung Galaxy A54), it pairs deep natural forest-green surfaces with tactile sage, moss, and restrained gold accents. Rather than feeling like a generic SaaS dashboard or a stack of web forms, Memento uses editorial typography, organic proportions, progressive disclosure, and direct manipulation so daily check-ins feel unhurried and grounded.

## Compact Composition — binding refinement (28 December 2026)

Approved by Jari for the entire app: content determines the shape and size, not the component. Prefer a coherent, native Android composition over a stack of large cards. This refines the original Stitch export without changing Memento's palette, typography, illustrative identity, or existing accessibility and data contracts.

- **Lists first, cards when justified.** Group related items in one shared surface, with compact rows and subtle 1px separators. Do not give each transaction, task, or comparable list item its own rounded bordered card. Avoid cards within cards, redundant borders, excessive padding, arbitrary minimum heights, and empty space that does not serve the content.
- **Practical density targets (CSS pixels at 393px viewport):** ordinary interactive list rows approximately 48–60px; transaction rows approximately 56–60px; category illustrations approximately 32–36px; card inner padding 12–16px; related-item gaps 8–12px. Keep the existing 4px rhythm, 16px page margin and at least 44×44px actual touch targets (48px+ for primary actions and navigation). These are layout defaults, not hard maximum heights: content, accessibility, larger text, error states, and required controls may need more room. Do not shrink text or clip essential values merely to meet a density target.
- **Meaningful visual hierarchy.** Reserve larger hero surfaces for genuinely important figures, useful charts, or content that needs space. Prefer simple headings, flat rows, integrated controls, progressive disclosure and compact contextual actions for ordinary information. Keep the established color, typography, icons and illustrations; compact does not mean generic or cramped.
- **Financial period controls:** remove the permanent shared/global salary-period toolbar from every application screen, including the legacy settings/period/search bar. Default to the current salary period. Historical salary periods belong in financial settings; returning to the financial overview restores the current period. Retain the underlying period, account, date, and filtering capabilities, including contextual screen-specific controls where genuinely needed. A small context-specific period label or on-demand filter is not a permanent global toolbar; do not duplicate it across screens. Keep settings, search and export reachable through the appropriate local controls or menu.
- **Verification:** compare the actual rendered screen at the standard Android viewport with the approved composition. Check measured row height, visible meaningful items, correct title/amount alignment, touch areas, scroll end, overflow and unintended card-within-card styling from shared CSS. Use one primary style owner and fix conflicting rules at their source. A green functional test alone is not visual acceptance.

This is the default for all future designs and authorized changes. The explicit correction to the shared period toolbar and oversized transaction rows supersedes those parts of the earlier approved designs; other approved interactions and data remain intact. Do not silently redesign unrelated approved screens or publish an APK solely because this document was updated.

## End-to-End User Experience — binding refinement (29 December 2026)

Approved by Jari for the entire app: design the complete user journey, not isolated screens. Begin with the user's intent and the first actual tap, including entry points from other screens. Follow every materially affected action through intermediate states, confirmation, the resulting data/state and the next natural destination. A visually polished first screen does not compensate for an awkward or unfinished subsequent flow.

- **Continuity and context:** preserve the selected item, filters, scroll position, draft and relevant focus on returning where appropriate. Make the current location, action result and next step clear; do not force the user to find the saved result again.
- **Compact, intentional interactions:** prefer contextual inline expansion, morphing and direct manipulation when they reduce effort; use a sheet or separate editor when the task genuinely needs space. Avoid unnecessary taps, duplicated actions, nested dialogs, forced keyboard opening, excessive scrolling and abrupt context loss. Keep touch targets, accessibility and reduced-motion behavior intact.
- **Complete branches:** design meaningful empty, loading, selection, editing, success, failure, cancellation, back, undo/retry and permission/offline states where applicable. Show success only after confirmed completion; preserve input on failure. Cross-domain or external handoffs require deliberate selection and truthful feedback, not assumed completion.
- **Prototype and evidence:** every materially changed journey must be interactively traversable from its entry to its end state, including relevant branches and returning/reopening. Simulate only with explicit disclosure outside the product interface. Review the sequence of real mobile actions and intermediate/end states at 393 CSS-px, not merely static screens. Keep the existing approved references, data, safety and release contracts; this refinement does not authorize unrelated redesign or publication.

## Function Re-evaluation — binding refinement (29 December 2026)

Every substantive development or redesign begins by re-evaluating the affected capabilities, not by copying their existing implementation. The current app is evidence of behavior, not a prescription for the best interaction. Assess the actual user goal, necessity, friction, overlapping actions, alternative workflows and end-to-end outcomes, including relevant prompts, settings, validation and connected features.

- Prefer the simplest effective solution: retain what works, simplify unnecessary steps, consolidate overlapping actions, and improve or replace awkward implementations where justified. Consider contextual controls, sensible defaults, automation with explicit consent, and native interaction patterns when they genuinely reduce effort. Never add functions or rewrite code merely for novelty.
- Compare alternatives against the same user goal, data and safety constraints. Measure meaningful gains where possible: fewer unnecessary actions, better discoverability, clearer output, less duplicated logic, or improved performance. For AI prompts, evaluate representative outputs rather than assuming shorter is better.
- Record the chosen approach and reason in the existing coverage/acceptance record, including why a sound existing function is retained. Preserve approved designs, functionality, accessibility, data and security until any material change has been explicitly approved. This applies proportionally to affected journeys only; it does not authorize unrelated redesign, automatic deletion or publication.

## Colors

Memento uses a single unified dark forest-green palette across both Leven and Financiën. Deep moss and pine surfaces establish calm depth; sage (`#b9cebd`) anchors primary actions and active navigation; refined gold (`#edcc81`) is reserved sparingly for meaningful highlights, selected states, and key moments. Semantic hues (`positive`, `danger`) carry financial and status meaning only.

- **Background & Surfaces:** Layered forest greens (`#101d16` → `#1b3024` → `#223c2c`) create tonal depth without heavy drop shadows or GPU-expensive live backdrop blurs.
- **Sage & Moss:** Interactive primary controls and active pills use sage (`#b9cebd`) with deep forest ink (`#15271c`) for crisp legibility.
- **Gold Accent:** Used with restraint for active period markers, selected options, and subtle signature flourishes.

```yaml
colors:
  background: "#101d16"
  on-background: "#edf4ed"
  surface: "#1b3024"
  on-surface: "#edf4ed"
  surface-raised: "#223c2c"
  on-surface-raised: "#edf4ed"
  surface-deep: "#0d1812"
  on-surface-deep: "#edf4ed"
  muted: "#b6c8ba"
  line: "#3c5745"
  primary: "#b9cebd"
  on-primary: "#15271c"
  primary-container: "#214c37"
  on-primary-container: "#edf4ed"
  secondary: "#7da584"
  on-secondary: "#101d16"
  accent: "#edcc81"
  on-accent: "#1f1600"
  positive: "#8defb5"
  on-positive: "#0a2014"
  danger: "#f0b2ac"
  on-danger: "#410002"
```

## Typography

Memento pairs **Gelasio** (a warm transitional serif echoing Memento's editorial Baskerville wordmark) for display figures and screen titles with **PT Sans** (a clear humanist sans-serif) for scannable rows, controls, and metadata, and **Red Hat Mono** for compact codes or technical badges. All currency, dates, and percentages use `tabular-nums` so numbers align cleanly without horizontal jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Gelasio"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Gelasio"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "PT Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "PT Sans"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "PT Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Built for a 393 CSS-px Android viewport with 16px outer horizontal margins and a 4px base rhythm. Interactive touch targets are at least `44px × 44px`, with primary actions and bottom navigation targets at `48px+`. Sticky bottom navigation and floating controls respect `env(safe-area-inset-bottom)` so the last list item never hides behind system gestures.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 28px
  page-margin: 16px
```

## Elevation & Depth

Depth is communicated through tonal surface steps (`background` `#101d16` → `surface` `#1b3024` → `surface-raised` `#223c2c`) and crisp `1px` hairline borders (`line` `#3c5745` or subtle translucent sage) rather than heavy drop shadows or GPU-intensive live `backdrop-filter` blurs. Modal sheets and drawers use a solid deep forest surface (`surface-deep` `#0d1812`) over a dimmed scrim.

## Shapes

Organic, calm curvature without excessive pill-stacking: small controls and chips use `12px`, primary cards and list containers use `16px`–`20px`, hero summary surfaces and bottom sheets use `26px`, and circular toggles or FABs use `9999px`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 26px
  full: 9999px
```

## Motion & Micro-interaction

Motion explains state changes rather than decorating the screen. Touch feedback is immediate (`80ms`); inline expansions and sheet transitions decelerate smoothly (`220ms`–`280ms`). All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  touch-feedback:
    duration: 80ms
    delay: 0ms
    timingFunction: ease-out
  select-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  task-complete:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  inline-expand:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  container-morph:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  screen-transition:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All visible copy is in natural Dutch (`nl-NL`), calm, and direct.

- **Self-explanatory UI:** No tutorial text, no "tik hier" or "veeg voor grafieken" instructions, and no redundant subtitles. Let values, labels, and affordances speak for themselves.
- **Formatting:** Dutch currency (`€ 1.240,50` or `− € 48,20`), short Dutch dates (`27 dec`), and `tabular-nums` on all amounts and percentages.
- **Actions:** Verb-led labels (`Nieuwe transactie`, `Saldo afstemmen`, `Bewaar transactie`) instead of generic `OK` or `Verzenden`.

## Components

The original Stitch export referred to sticker sheets in components/ that are not present in the repository. Use the actual [central tokens](assets/memento-tokens.css) and existing component, renderer and cascade owners identified from current source, not invented paths or parallel component systems. Button, card, chip and modal treatments follow the tokens above and approved screen references. Inspect the owning CSS/JS before reuse; preserve functionality and approved references.

## Index & Contour — binding refinement (28 December 2026)

Jari selected Index for the full navigation menu and Contour for app-wide pictograms. Index uses one shared list surface per group, compact 48px+ rows, 32px icons, a quiet selected marker, one domain switch, settings and close. Contour replaces the painted miniature icon artwork with transparent original sage-line SVGs and restrained gold detail; controls inherit their context colour. Keep the existing 67 icon IDs, category mappings, labels, accessibility and stored preferences. Meaningful landscape illustrations, the logo and current launcher assets are not pictograms and remain intact. Remove obsolete image files, cache entries and legacy styling only after consumer and regression checks. This explicit choice supersedes the older material-icon rendering preference, not the overall Signature 2.0 identity.

## Android-only interaction and Visual First — binding refinement (29 December 2026)

Memento is an Android-only product; browser tooling and HTML prototypes remain implementation/verification tools. Capacitor/WebView is not a request for a native rewrite. The agent follows the [Master AGENTS 2.0](AGENTS.md) task router, including the actual-screen baseline before substantial design. Use actual fonts, illustrations, icons, app chrome and relevant screenshots; visual baseline is not a constraint on creative composition. Use fitting modern Android interaction patterns (inline, direct manipulation, morphing, meaningful gestures, haptics, organic motion), verify platform support and accessible fallbacks. For detailed interaction and acceptance rules see [Signature 2.0 §8](docs/product/02_DESIGN_SYSTEM.md) and [Android UX](docs/android-pwa-ux-standaard.md). No desktop/web product target unless explicitly authorized later. Preserve all earlier approved designs and safety contracts. Motion timings above are defaults; meaningful longer ritual animations are permitted with responsiveness and reduced-motion alternatives.
