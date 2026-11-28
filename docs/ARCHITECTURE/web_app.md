# Web-app (`web/`)

Status: planlagt (trin 3–10).

## Principper
Vanilla ES modules, ingen frameworks, intet build-step, ingen npm-pakker. Relative stier overalt (Pages serverer under `/<repo>/`). Ingen `innerHTML` med data: DOM bygges via `ui/dom.js`.

## Lag
- **`js/config.js`:** eneste kilde til sværhedsgrader, formater, feedback-tider, leaderboard-grænse, navnelængde og storage-nøgler.
- **`js/core/`:** ren logik uden DOM: `random`, `masks`, `choices`, `search`, `session`, `ranking`, `format`. Testes med `node --test` i `web/tests/`.
- **`js/services/`:** `data.js` (indlæser gen-JSON), `storage.js` (leaderboard og sidste navn i `localStorage`, tåler fejl), `timer.js` (pause/resume).
- **`js/ui/`:** `router.js` (skærme eksporterer `mount`/`unmount`), `dom.js`, `screens/` (start, game, results, leaderboard) og `components/` (pokeball, topbar, tileImage, answerChoices, answerSearch, leaderboardList, difficultyTabs, nameDialog, iconButton).
- **`css/`:** `tokens.css`, `base.css`, `components.css`, `screens.css`.

## Interfaces
Detaljerede signaturer står i `docs/plans/implementation_plan.md` (afsnit "Modul-interfaces"). Opdatér denne fil, når de ændres under implementeringen.

## Vigtige regler
- Ingen scroll: `100dvh` / `--app-height` styret af `visualViewport`.
- Leaderboard-entries gemmes under `pgg.v1.scores`, sidste navn under `pgg.v1.lastName`.
- `unmount` skal rydde timere og listeners.

## Afhængigheder
Data fra `web/data/gen1.json` (se [data_fetcher.md](data_fetcher.md)).
