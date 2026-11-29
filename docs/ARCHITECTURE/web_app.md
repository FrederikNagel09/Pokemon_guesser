# Web-app (`web/`)

Status: trin 10 implementeret (designsystem, app-skal, router, core-logik, services, startside, spilskærm med MC og FT, navnedialog, afbrydelse, slutskærm og leaderboard).

## Principper
Vanilla ES modules, ingen frameworks, intet build-step, ingen npm-pakker. Relative stier overalt (Pages serverer under `/<repo>/`). Ingen `innerHTML` med data: DOM bygges via `ui/dom.js`.

## Lag
- **`js/config.js`:** eneste kilde til sværhedsgrader, formater, feedback-tider, leaderboard-grænse, navnelængde og storage-nøgler.
- **`js/core/`:** ren logik uden DOM: `random`, `masks`, `choices`, `search`, `session`, `ranking`, `format`, `entry`, `generations`, `dex` (se [pokedex.md](pokedex.md)). Testes med `node --test` i `web/tests/`.
- **`js/services/`:** `data.js` (indlæser gen-JSON og, ved behov, `dex{n}.json` via `loadDex`), `storage.js` (leaderboard og sidste navn i `localStorage`, tåler fejl), `timer.js` (pause/resume).
- **`js/ui/`:** `router.js` (`createRouter(root, screens, ctx)`; skærme eksporterer `mount`/`unmount`), `dom.js` (`el`, `svg`, `clear`), `viewport.js` (`trackViewport`: sætter `--app-height` fra `visualViewport`), `screens/` (start, game, results, leaderboard, pokedex, pokemon) og `components/` (pokeball, topbar, tileImage, answerChoices, answerSearch, leaderboardList, difficultyTabs, targetTabs, nameDialog, iconButton).
- **`css/`:** `tokens.css`, `base.css`, `components.css`, `screens.css`.

## Implementeringsnoter (trin 4–5)
- `session.js`: `next()` kaster, hvis runden ikke er besvaret. `answer()` kaster ved ukendt slug, dobbelt-svar eller afsluttet spil. `isFinished` bliver sand, når der er kaldt `next()` efter sidste runde. Masker og choices bygges, når runden begynder (choices kun for `mc`). Tager `target` ("name"/"number") for at vælge MC-strategi.
- `search.js`: fuzzy-match bruger optimal string alignment (Damerau–Levenshtein) og tærskel ≤ 2. Fuzzy sorteres efter afstand, derefter alfabetisk.
- `ranking.js`: `rankEntries` filtrerer på sværhedsgrad og returnerer kopier med `rank`. `leaderboardView` returnerer `extra` kun, hvis highlight ligger uden for `limit`.
- `storage.js`: `createStorage(backend?)` slår `localStorage` op først ved brug og sluger alle fejl. Ugyldige entries (ikke-objekter) filtreres fra. `requestPersistence()` returnerer `false` uden `navigator.storage`.
- `timer.js`: `start()` nulstiller, `stop` er det samme som `pause`.
- `main.js` kalder `requestPersistence()` og giver routeren `ctx = { pokedex, storage }` (se Generationer).

## Implementeringsnoter (trin 6)
- `screens/start.js`: header (pokéball, tre-linjers titel, trofæknap → `leaderboard`) og en `<form>` med to radio-fieldsets bygget ud fra `DIFFICULTIES`/`FORMATS`. Første option er valgt (Easy/MC). Submit kalder `router.show('game', { difficulty, format })`.
- `components/pokeball.js` (`pokeball(size)`) og `components/iconButton.js` (`iconButton({label, icon, onClick})`, `trophyIcon()`) bygger SVG via `dom.svg`.

## Implementeringsnoter (trin 7–8)
- `screens/game.js`: opretter `GameSession`, timer og komponenter. Flow: `answer` → topbar → `tile.reveal()` → `setTimeout(FEEDBACK_MS)` (0,5 s rigtigt, 1,5 s forkert) → `next()`. Dobbeltsvar under feedback ignoreres. `unmount` rydder timeout, topbar-interval og timer. Se trin 9–10 for [x], slut og gem.
- `answerChoices` og `answerSearch` har samme kontrakt: `reset(round)` og `showFeedback({ correct, answer, target })`; svar rapporteres via `onAnswer(slug)`.
- `answerNumber`: free text ved `target="number"` (også Quick Round). Kun cifre; grøn "Guess"-knap (`.btn--primary`, samme højde som inputtet) til højre. Knappen er deaktiveret, til tallet matcher en pokémon i puljen; Enter sender også. Ingen forslagsliste.
- `answerSearch`: kun navne. Combobox + `role="listbox"` med `aria-activedescendant`. Første forslag er markeret; pil op/ned (`moveIndex` i `search.js`) og Enter. `readOnly` under feedback. Forslag-området har fast højde, så layoutet ikke hopper. Feedback farver kun inputtet; det rigtige svar vises på billedet (se nedenfor).
- FT-layout: `[data-format="ft"]` bruger rækker `auto / 1fr / auto` (ikke 10/50/40), så billedet krymper, når tastaturet åbner.
- `topbar.js` poller `timer.elapsedMs()` hvert 250 ms. `tileImage.js`: `render`, `reveal`, `preload`. `GameSession.upcoming` giver næste pokémon til preload.

## Implementeringsnoter (trin 9–10)
- `core/entry.js`: `cleanName(text, max)` og `createEntry({...})` (bygger entry i lagringsformatet). `format.js` har `scoreLine(entry, rank)`.
- `nameDialog.js`: `showNameDialog({ title, confirmLabel, cancelLabel?, askName?, initialName? })` → `Promise<string|null>` (navn, `""` uden `askName`, `null` ved annullér). Uden `cancelLabel` kan dialogen ikke lukkes med Escape. Tom/blank navn afvises.
- `game.js`: [x] pauser timer og feedback-timeout (resterende tid gemmes og genoptages ved "Resume"). m > 0: "Save & quit" gemmer og går til `start`; m = 0: "Quit" gemmer intet. Ved slut: dialog "Game over" (kun "Save") → gem → `results` med `{ entryId, difficulty, entry }`. `entry` er fallback, hvis `localStorage` ikke kan skrives.
- `results.js`: scorelinje (`scoreLine`) og `leaderboardList` med eget resultat markeret grønt.
- `leaderboardList.js`: `createLeaderboardList({ ranked, highlightId, limit })`; tom liste giver "No scores yet", egen række uden for top 10 vises under en skillelinje. Rad = grid `1fr auto 1fr` (rang+navn, score centreret, tid+tag); plads 1–3 har guld/sølv/bronze-farve.
- `difficultyTabs.js`: `createDifficultyTabs({ selected, panelId, onSelect })` med `role="tablist"`, roving tabindex og pil/Home/End.
- `screens/leaderboard.js`: faner (Easy valgt) og liste; [x] går til `start`. `iconButton.js` har `closeIcon()`.

## Spiltyper (format, mål, Quick Round)
- `config.js`: `FORMATS` har `mc`, `ft` og `quick` (labels med `\n`, vist med `white-space: pre-line`), `TARGETS` har `name`/`number`, `QUICK_ROUND = { count: 50, limitMs: 600000 }`.
- **Mål (`target`):** `game.js` får `{ difficulty, format, target }`. `name` gætter navnet og viser nummeret som ledetråd; `number` gætter nummeret og viser navnet. Ledetråden (`tile.setHint`) står centreret øverst på billedet, lige under topbaren. `answerChoices` viser `#id` og `answerSearch` bruger et numerisk input (kun cifre, ét forslag `#id`) i number-tilstand.
- **Rigtigt svar ved forkert gæt:** `tile.showAnswer(text)` viser "It was" (lille) og svaret (stort, grønt) øverst på billedet med tyk sort kant. Ryddes i `tile.render`.
- **Number-score:** `GameSession.answer` returnerer `diff = |gættet id − rigtigt id|`; `stats.diff` er summen (lavere er bedre).
- **MC-valg:** Ved navne vælger `buildChoices` naboer efter id: 1 ned + 2 op eller 2 ned + 1 op; ved listens ender flyttes overskuddet til den anden side. Ved numre vælger `buildRandomChoices` 3 tilfældige andre fra puljen (naboer ville afsløre svaret).
- **Quick Round:** `format: "quick"` bruger fri tekst (`data-format="ft"`-layout), `GameSession` med `count: 50`, og topbaren tæller ned (`limitMs`). Når tiden løber ud, eller alle runder er besvaret, går spillet til `results` med `{ quick: { passed, ... } }`. Intet gemmes, og der er ingen navnedialog; [x] gemmer heller ikke.
- **Leaderboard:** entries har `target` og `diff` (ældre entries uden `target` tæller som `name`). `rankEntries(entries, difficulty, target)`; number rangeres efter flest besvarede, så mindste `diff`, tid, dato (afbrudte spil kan ikke vinde). `screens/leaderboard.js` har en Name/Number-kontakt (`targetTabs.js`) over sværhedsfanerne.
- `sw.js`: cache er bumpet til `pgg-v4`; `targetTabs.js`, `generations.js` og `data/gen1-9.json` er i SHELL.

## Generationer
- `config.js`: `GENERATIONS = [1..9]`, `DEFAULT_GENS = [1]`.
- `main.js` indlæser alle ni generationer (`loadGenerations`) og giver routeren `ctx = { pokedex, storage }` (`pokedex[gen]` = liste sorteret efter id).
- `core/generations.js`: `poolFor(pokedex, gens)` (samlet pulje sorteret efter id), `starters(list)` (1., 4. og 7. pokémon; i gen 5 springes Victini #494 over) og `entryGens(entry)` (ældre entries uden `gens` er gen 1).
- **Startside:** scroller lodret (`overflow-y: auto` på `[data-screen="start"]`; de andre skærme scroller ikke). "Start Game" står øverst i formen, over valgene. Fieldset "Generation" øverst med 3×3 uafhængige checkbokse (`.gen-card`). Hvert kort er delt i tre lige store felter med starternes billeder og "Gen N" nederst; valgte kort har guld-glødende kant. Gen 1 er valgt som standard. "Start Game" er deaktiveret, hvis ingen er valgt. Submit sender `gens` med til `game`.
- **Spil:** puljen er `poolFor(ctx.pokedex, gens)`, så MC-naboer og fri-tekst-søgning kun bruger de valgte generationer. Kun spil med præcis én generation (og ikke Quick Round) gemmes. Spil med flere generationer slutter uden navnedialog på `results` med `{ unranked: {...} }` (samme visning som Quick Round, med noten "Only single-generation runs are saved"), og [x] gemmer intet.
- **Leaderboard:** entries har `gens`. Rækker viser `G{n}`-tag ved siden af format-tagget. Name rangeres efter andel rigtige af hele generationen (`correct/total`), vist som procent; number efter andel besvarede, så gennemsnitlig afstand pr. svar. Resultatets scorelinje er `70/151 (46%)`.

## Interfaces
Detaljerede signaturer står i `docs/plans/implementation_plan.md` (afsnit "Modul-interfaces"). Opdatér denne fil, når de ændres under implementeringen.

## Vigtige regler
- Ingen scroll (undtagen startsiden og Pokédex-skærmene): `100dvh` / `--app-height` styret af `visualViewport`.
- Leaderboard-entries gemmes under `pgg.v1.scores`, sidste navn under `pgg.v1.lastName`.
- `unmount` skal rydde timere og listeners.

## Afhængigheder
Data fra `web/data/gen1.json` … `gen9.json` (se [data_fetcher.md](data_fetcher.md)).

## Bootstrap (`main.js`)
Starter `trackViewport()`, indlæser gen 1–9 via `loadGenerations` og opretter routeren med `ctx = { pokedex, storage }`. Fejler indlæsningen, vises "Could not load Pokémon data". Alle seks skærme (start, game, results, leaderboard, pokedex, pokemon) er ægte.

## CSS
`tokens.css` (custom properties), `base.css` (reset, `#app` med `--app-height` og safe-area-padding, ingen scroll), `components.css` (btn, icon-btn, topbar, choice-card, tabs, leaderboard-row, dialog, tile-image), `screens.css` (spilskærmens 10/50/40-grid).
