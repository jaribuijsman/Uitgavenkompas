# Memento

Persoonlijke Android-app (Capacitor/WebView + native Android). Geen afzonderlijk webproduct.

- Android-productbasis: `feature/android-apk`.
- Ontwikkeling: [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md), [productbronnen](docs/product/README.md) en [technische roadmap](docs/TECHNISCHE_ROADMAP.md).
- `npm run build:web` genereert de Android-webbundel `www/`; `npm run test:migration` voert de bestaande migratie- en financiële coretests uit. Android-build en toepasselijke QA volgen de actuele planner en workflows.

## Korte ontwikkelfeedback

Gebruik een normale checkout op de geautoriseerde werkbranch (Node 22.23.5 voor de bestaande tooling- en primaire Android-QA-route; Node 24.22.3 voor domein-/compatibiliteitsroutes). Controleer eerst de actuele testbasis volgens AGENTS §5. Deze bestaande commando's vereisen geen APK, signing of release:

```sh
node --test tests/quality-gates.test.cjs
node tests/grocery-import-storage.cjs
npm run build:web
node --test tests/android-bundle.test.cjs
```

De eerste controle toetst bron-/gatecontracten zonder gegenereerde bundel. De tweede gebruikt de bestaande fictieve opslagfixture en de echte opslagguard; dit is geen fysieke toesteltest. Voer de geraakte controles uit, niet automatisch alle vier. Voor browserfeedback gebruikt de primaire Android-route de bestaande Playwright-configuratie met de lokale HTTP-server op 127.0.0.1:8765; volg de actuele workflow voor installatie. Voor Android-dependencies gebruikt de build `npm ci` met de vastgelegde `package-lock.json`; gebruik lokaal eveneens `npm ci`. De runner-versies zijn op de daadwerkelijk waargenomen versies vastgezet. De bestaande directe browserversies (1.58.2 primair, 1.62.1 compatibiliteit) blijven voorlopig onderscheiden; geïsoleerde lockfilekandidaten worden eerst werkelijk getest. Houd bij een volgende versiebumpsnede ook beide rootversievelden in `package-lock.json` synchroon met `package.json` (bijvoorbeeld `npm version <volgende-versie> --no-git-tag-version --ignore-scripts`). De huidige planner behandelt een lockfilewijziging conservatief: geen Quick Release op basis van een handmatige metadata-uitzondering. Zie roadmap voor open bewijs. Bij ontbrekende checkout: bestaande `Validate Android tooling <onderwerp>` op een `work/memento-*`-branch voor tooling-QA, geen kandidaat of publicatie.
