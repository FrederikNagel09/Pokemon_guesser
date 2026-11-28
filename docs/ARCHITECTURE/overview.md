# Architecture Overview

Et Pokémon-gættespil til iPhone. Et Python-script henter data fra PokéAPI og gemmer det som JSON. Spillet er en statisk web-app (PWA), som hostes på GitHub Pages og installeres på telefonens hjemmeskærm via Safari.

## Components

| Component | Doc | Purpose |
|---|---|---|
| App-platform (PWA) | [app_platform.md](app_platform.md) | Samlet plan: datahenter, web-app, PWA-filer, hosting og installation på iPhone |
| Datahenter | [data_fetcher.md](data_fetcher.md) | Python-script: PokéAPI → `web/data/gen1.json` og billeder |
| Web-app | [web_app.md](web_app.md) | Core-logik, services og UI (vanilla JS) |
| PWA og deploy | [pwa.md](pwa.md) | Manifest, service worker, ikoner og GitHub Pages |
