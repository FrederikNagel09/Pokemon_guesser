# Web-app (`web/`)

Status: trin 8 implementeret (designsystem, app-skal, router, core-logik, services, startside og spilskærm med MC og FT). Navnedialog, slutskærm og leaderboard (trin 9–10) er planlagt.

## Principper
Vanilla ES modules, ingen frameworks, intet build-step, ingen npm-pakker. Relative stier overalt (Pages serverer under `/<repo>/`). Ingen `innerHTML` med data: DOM bygges via `ui/dom.js`.

## Lag
- **`js/config.js`:** eneste kilde til sværhedsgrader, formater, feedback-tider, leaderboard-grænse, navnelængde og storage-nøgler.
- **`js/core/`:** ren logik uden DOM: `random`, `masks`, `choices`, `search`, `session`, `ranking`, `format`. Testes med `node --test` i `web/tests/`.
- **`js/services/`:** `data.js` (indlæser gen-JSON), `storage.js` (leaderboard og sidste navn i `localStorage`, tåler fejl), `timer.js` (pause/resume).
- **`js/ui/`:** `router.js` (`createRouter(root, screens, ctx)`; skærme eksporterer `mount`/`unmount`), `dom.js` (`el`, `svg`, `clear`), `viewport.js` (`trackViewport`: sætter `--app-height` fra `visualViewport`), `screens/` (start, game, results, leaderboard) og `components/` (pokeball, topbar, tileImage, answerChoices, answerSearch, leaderboardList, difficultyTabs, nameDialog, iconButton).
- **`css/`:** `tokens.css`, `base.css`, `components.css`, `screens.css`.

## Implementeringsnoter (trin 4–5)
- `session.js`: `next()` kaster, hvis runden ikke er besvaret. `answer()` kaster ved ukendt slug, dobbelt-svar eller afsluttet spil. `isFinished` bliver sand, når der er kaldt `next()` efter sidste runde. Masker og choices bygges, når runden begynder (choices kun for `mc`).
- `search.js`: fuzzy-match bruger optimal string alignment (Damerau–Levenshtein) og tærskel ≤ 2. Fuzzy sorteres efter afstand, derefter alfabetisk.
- `ranking.js`: `rankEntries` filtrerer på sværhedsgrad og returnerer kopier med `rank`. `leaderboardView` returnerer `extra` kun, hvis highlight ligger uden for `limit`.
- `storage.js`: `createStorage(backend?)` slår `localStorage` op først ved brug og sluger alle fejl. Ugyldige entries (ikke-objekter) filtreres fra. `requestPersistence()` returnerer `false` uden `navigator.storage`.
- `timer.js`: `start()` nulstiller, `stop` er det samme som `pause`.
- `main.js` kalder `requestPersistence()` og giver routeren `ctx = { pokemon, storage }`.

## Implementeringsnoter (trin 6)
- `screens/start.js`: header (pokéball, tre-linjers titel, trofæknap → `leaderboard`) og en `<form>` med to radio-fieldsets bygget ud fra `DIFFICULTIES`/`FORMATS`. Første option er valgt (Easy/MC). Submit kalder `router.show('game', { difficulty, format })`.
- `components/pokeball.js` (`pokeball(size)`) og `components/iconButton.js` (`iconButton({label, icon, onClick})`, `trophyIcon()`) bygger SVG via `dom.svg`.

## Implementeringsnoter (trin 7–8)
- `screens/game.js`: opretter `GameSession`, timer og komponenter. Flow: `answer` → topbar → `tile.reveal()` → `setTimeout(FEEDBACK_MS)` → `next()`. Dobbeltsvar under feedback ignoreres. `unmount` rydder timeout, topbar-interval og timer. Indtil trin 9 går [x] direkte til `start`, og slut går til `results` uden dialog/gem.
- `answerChoices` og `answerSearch` har samme kontrakt: `reset(round)` og `showFeedback({ correct, answer, target })`; svar rapporteres via `onAnswer(slug)`.
- `answerSearch`: combobox + `role="listbox"` med `aria-activedescendant`. Første forslag er markeret; pil op/ned (`moveIndex` i `search.js`) og Enter. `readOnly` under feedback. Forslag-området har fast højde, så layoutet ikke hopper. Forkert svar viser "It was {Name}" i `.search__note`.
- FT-layout: `[data-format="ft"]` bruger rækker `auto / 1fr / auto` (ikke 10/50/40), så billedet krymper, når tastaturet åbner.
- `topbar.js` poller `timer.elapsedMs()` hvert 250 ms. `tileImage.js`: `render`, `reveal`, `preload`. `GameSession.upcoming` giver næste pokémon til preload.

## Interfaces
Detaljerede signaturer står i `docs/plans/implementation_plan.md` (afsnit "Modul-interfaces"). Opdatér denne fil, når de ændres under implementeringen.

## Vigtige regler
- Ingen scroll: `100dvh` / `--app-height` styret af `visualViewport`.
- Leaderboard-entries gemmes under `pgg.v1.scores`, sidste navn under `pgg.v1.lastName`.
- `unmount` skal rydde timere og listeners.

## Afhængigheder
Data fra `web/data/gen1.json` (se [data_fetcher.md](data_fetcher.md)).

## Bootstrap (`main.js`)
Starter `trackViewport()`, indlæser gen 1 via `loadGeneration` og opretter routeren med `ctx = { pokemon, storage }`. Fejler indlæsningen, vises "Could not load Pokémon data". Startsiden er ægte; indtil trin 7–10 er de øvrige skærme midlertidige placeholders defineret i `main.js`, der kun skifter til næste skærm.

## CSS
`tokens.css` (custom properties), `base.css` (reset, `#app` med `--app-height` og safe-area-padding, ingen scroll), `components.css` (btn, icon-btn, topbar, choice-card, tabs, leaderboard-row, dialog, tile-image), `screens.css` (spilskærmens 10/50/40-grid).
