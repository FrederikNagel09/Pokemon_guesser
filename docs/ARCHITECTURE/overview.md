# Architecture Overview

Et Pokémon-gættespil til iPhone. Et Python-script henter data fra PokéAPI og gemmer det som JSON. Spillet er en statisk web-app (PWA), som hostes på GitHub Pages og installeres på telefonens hjemmeskærm via Safari.

## Components

| Component | Doc | Purpose |
|---|---|---|
| App-platform (PWA) | [app_platform.md](app_platform.md) | Samlet plan: datahenter, web-app, PWA-filer, hosting og installation på iPhone |
| Datahenter | [data_fetcher.md](data_fetcher.md) | Python-script: PokéAPI → `web/data/gen{1..9}.json`, `dex{1..9}.json`, billeder og sprites |
| Web-app | [web_app.md](web_app.md) | Core-logik, services og UI (vanilla JS) |
| PWA og deploy | [pwa.md](pwa.md) | Manifest, service worker, ikoner og GitHub Pages |
| Pokédex | [pokedex.md](pokedex.md) | Oversigt over alle pokémon og infoside pr. pokémon (`dex{n}.json`, sprites) |
| Team builder | [team_builder.md](team_builder.md) | Hold på seks: forsvar, dækning og move-optimizer (`team.js`, `moveOptimizer.js`) |
