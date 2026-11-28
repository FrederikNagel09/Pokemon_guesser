# Web-app (`web/`)

Status: trin 5 implementeret (designsystem, app-skal, router, `config.js`, al core-logik og alle services). UI-skærme og -komponenter (trin 6–10) er planlagt.

## Principper
Vanilla ES modules, ingen frameworks, intet build-step, ingen npm-pakker. Relative stier overalt (Pages serverer under `/<repo>/`). Ingen `innerHTML` med data: DOM bygges via `ui/dom.js`.

## Lag
- **`js/config.js`:** eneste kilde til sværhedsgrader, formater, feedback-tider, leaderboard-grænse, navnelængde og storage-nøgler.
- **`js/core/`:** ren logik uden DOM: `random`, `masks`, `choices`, `search`, `session`, `ranking`, `format`. Testes med `node --test` i `web/tests/`.
- **`js/services/`:** `data.js` (indlæser gen-JSON), `storage.js` (leaderboard og sidste navn i `localStorage`, tåler fejl), `timer.js` (pause/resume).
- **`js/ui/`:** `router.js` (`createRouter(root, screens, ctx)`; skærme eksporterer `mount`/`unmount`), `dom.js` (`el`, `clear`), `viewport.js` (`trackViewport`: sætter `--app-height` fra `visualViewport`), `screens/` (start, game, results, leaderboard) og `components/` (pokeball, topbar, tileImage, answerChoices, answerSearch, leaderboardList, difficultyTabs, nameDialog, iconButton).
- **`css/`:** `tokens.css`, `base.css`, `components.css`, `screens.css`.

## Implementeringsnoter (trin 4–5)
- `session.js`: `next()` kaster, hvis runden ikke er besvaret. `answer()` kaster ved ukendt slug, dobbelt-svar eller afsluttet spil. `isFinished` bliver sand, når der er kaldt `next()` efter sidste runde. Masker og choices bygges, når runden begynder (choices kun for `mc`).
- `search.js`: fuzzy-match bruger optimal string alignment (Damerau–Levenshtein) og tærskel ≤ 2. Fuzzy sorteres efter afstand, derefter alfabetisk.
- `ranking.js`: `rankEntries` filtrerer på sværhedsgrad og returnerer kopier med `rank`. `leaderboardView` returnerer `extra` kun, hvis highlight ligger uden for `limit`.
- `storage.js`: `createStorage(backend?)` slår `localStorage` op først ved brug og sluger alle fejl. Ugyldige entries (ikke-objekter) filtreres fra. `requestPersistence()` returnerer `false` uden `navigator.storage`.
- `timer.js`: `start()` nulstiller, `stop` er det samme som `pause`.
- `main.js` kalder `requestPersistence()` og giver routeren `ctx = { pokemon, storage }`.

## Interfaces
Detaljerede signaturer står i `docs/plans/implementation_plan.md` (afsnit "Modul-interfaces"). Opdatér denne fil, når de ændres under implementeringen.

## Vigtige regler
- Ingen scroll: `100dvh` / `--app-height` styret af `visualViewport`.
- Leaderboard-entries gemmes under `pgg.v1.scores`, sidste navn under `pgg.v1.lastName`.
- `unmount` skal rydde timere og listeners.

## Afhængigheder
Data fra `web/data/gen1.json` (se [data_fetcher.md](data_fetcher.md)).

## Bootstrap (`main.js`)
Starter `trackViewport()`, indlæser gen 1 via `loadGeneration` og opretter routeren med `ctx = { pokemon, storage }`. Fejler indlæsningen, vises "Could not load Pokémon data". Indtil trin 6–10 er skærmene midlertidige placeholders defineret i `main.js`, der kun skifter til næste skærm.

## CSS
`tokens.css` (custom properties), `base.css` (reset, `#app` med `--app-height` og safe-area-padding, ingen scroll), `components.css` (btn, icon-btn, topbar, choice-card, tabs, leaderboard-row, dialog, tile-image), `screens.css` (spilskærmens 10/50/40-grid).
