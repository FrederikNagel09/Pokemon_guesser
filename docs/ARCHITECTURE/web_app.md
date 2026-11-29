# Web-app (`web/`)

Status: implementeret (designsystem, app-skal, router, core-logik, services, startside, spilskærm med MC, FT og Quick Round, spillelængde, silhuet, daily challenge, stat duel, navnedialog, afbrydelse, slutskærm, leaderboard, progression, Pokédex og team builder).

## Principper
Vanilla ES modules, ingen frameworks, intet build-step, ingen npm-pakker. Relative stier overalt (Pages serverer under `/<repo>/`). Ingen `innerHTML` med data: DOM bygges via `ui/dom.js`.

## Lag
- **`js/config.js`:** eneste kilde til sværhedsgrader, formater, mål, spillelængder (`LENGTHS`), generationer, standardvalg (`DEFAULT_SETTINGS`), daily (`DAILY`), stat duel (`DUEL_STATS`, `DUEL_REVEAL_MS`), feedback-tider, leaderboard-grænse, navnelængde og storage-nøgler.
- **`js/core/`:** ren logik uden DOM: `random`, `masks`, `choices`, `search`, `session`, `ranking`, `format`, `entry`, `generations`, `settings`, `daily`, `duel`, `dex`, `progress`, `dexFilter` (se [pokedex.md](pokedex.md)), `team`, `moveOptimizer` (se [team_builder.md](team_builder.md)). Testes med `node --test` i `web/tests/`.
- **`js/services/`:** `data.js` (indlæser gen-JSON og, ved behov, `dex{n}.json` via `loadDex`), `storage.js` (leaderboard, sidste navn, sidste startvalg, daily og bedste duel-streak i `localStorage`, tåler fejl), `timer.js` (pause/resume).
- **`js/ui/`:** `router.js` (`createRouter(root, screens, ctx)`; skærme eksporterer `mount`/`unmount`), `dom.js` (`el`, `svg`, `clear`), `viewport.js` (`trackViewport`: sætter `--app-height` fra `visualViewport`), `screens/` (start, game, results, leaderboard, progress, duel, pokedex, pokemon, team) og `components/` (pokeball, topbar, tileImage, answerChoices, answerSearch, leaderboardList, difficultyTabs, segmentTabs, nameDialog, iconButton, answerNumber, abilityCard, infoCard, itemCard, filterDialog).
- **`css/`:** `tokens.css`, `base.css`, `components.css`, `screens.css`.

## Implementeringsnoter (trin 4–5)
- `session.js`: `next()` kaster, hvis runden ikke er besvaret. `answer()` kaster ved ukendt slug, dobbelt-svar eller afsluttet spil. `isFinished` bliver sand, når der er kaldt `next()` efter sidste runde. Masker og choices bygges, når runden begynder (choices kun for `mc`). Tager `target` ("name"/"number") for at vælge MC-strategi.
- `search.js`: fuzzy-match bruger optimal string alignment (Damerau–Levenshtein) og tærskel ≤ 2. Fuzzy sorteres efter afstand, derefter alfabetisk.
- `ranking.js`: `rankEntries` filtrerer på sværhedsgrad og returnerer kopier med `rank`. `leaderboardView` returnerer `extra` kun, hvis highlight ligger uden for `limit`.
- `storage.js`: `createStorage(backend?)` slår `localStorage` op først ved brug og sluger alle fejl. Ugyldige entries (ikke-objekter) filtreres fra. `requestPersistence()` returnerer `false` uden `navigator.storage`.
- `timer.js`: `start()` nulstiller, `stop` er det samme som `pause`.
- `main.js` kalder `requestPersistence()` og giver routeren `ctx = { pokedex, storage }` (se Generationer).

## Implementeringsnoter (trin 6)
- `screens/start.js`: header (til venstre Pokédex-knap → `pokedex` og holdknap → `team`; pokéball, tre-linjers titel, til højre progressionsknap → `progress` og trofæknap → `leaderboard`) og en `<form>` med radio-fieldsets bygget ud fra `DIFFICULTIES`/`FORMATS`/`TARGETS`. Valgene forudfyldes fra `storage.getLastSettings()` (se "Huskede startvalg"). Submit gemmer valgene med `setLastSettings` og kalder `router.show('game', { difficulty, format, target, gens })`.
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
- `nameDialog.js`: `showNameDialog({ title, message?, confirmLabel, cancelLabel?, askName?, initialName? })` (`message`: valgfri linje under titlen) → `Promise<string|null>` (navn, `""` uden `askName`, `null` ved annullér). Uden `cancelLabel` kan dialogen ikke lukkes med Escape. Tom/blank navn afvises.
- `game.js`: `pauseGame()`/`resumeGame()` (idempotente) pauser timer og feedback-timeout; resterende feedback-tid gemmes og genoptages. [x] bruger dem: m > 0: "Save & quit" gemmer og går til `start`; m = 0: "Quit" gemmer intet; "Resume" genoptager. Ved slut: dialog "Game over" (kun "Save") → gem → `results` med `{ entryId, difficulty, entry, settings }`. `entry` er fallback, hvis `localStorage` ikke kan skrives.
- **Baggrund:** `game.js` lytter på `visibilitychange`: skjult → `pauseGame()`; synlig igen → `resumeGame()`, medmindre en dialog er åben (quit-dialogen genoptager først ved "Resume"; "Game over"-dialogen har allerede stoppet timeren). Quick Rounds nedtælling bygger på `timer.elapsedMs()` og står derfor også stille. Listeneren fjernes i `unmount`.
- `results.js`: scorelinje (`scoreLine`), "Play again" og `leaderboardList` med eget resultat markeret grønt. Placeringen beregnes kun blandt entries med samme sværhedsgrad, mål og format.
- **Play again:** `game.js` sender spillets indstillinger som `settings = { difficulty, format, target, gens, length }` til `results` i begge forløb (søskende-param til `entryId`/`unranked`). `results.js` viser en grøn "Play again"-knap (`.results-again`) mellem resumé og leaderboard, som kalder `router.show('game', settings)`. Knappen skjules, hvis `settings` mangler.
- `leaderboardList.js`: `createLeaderboardList({ ranked, highlightId, limit })`; tom liste giver "No scores yet", egen række uden for top 10 vises under en skillelinje. Rad = grid `1fr auto 1fr` (rang+navn, score centreret, tid+tag); plads 1–3 har guld/sølv/bronze-farve.
- `difficultyTabs.js`: `createDifficultyTabs({ selected, panelId, onSelect })` med `role="tablist"`, roving tabindex og pil/Home/End.
- `screens/leaderboard.js`: kontakter, sværhedsfaner og liste; [x] går til `start` (se "Leaderboard pr. format"). `iconButton.js` har `closeIcon()`.

## Spiltyper (format, mål, Quick Round)
- `config.js`: `FORMATS` har `mc`, `ft` og `quick` (labels med `\n`, vist med `white-space: pre-line`), `TARGETS` har `name`/`number`, `QUICK_ROUND = { count: 50, limitMs: 600000 }`.
- **Mål (`target`):** `game.js` får `{ difficulty, format, target }`. `name` gætter navnet og viser nummeret som ledetråd; `number` gætter nummeret og viser navnet. Ledetråden (`tile.setHint`) står centreret øverst på billedet, lige under topbaren. `answerChoices` viser `#id` og `answerSearch` bruger et numerisk input (kun cifre, ét forslag `#id`) i number-tilstand.
- **Rigtigt svar ved forkert gæt:** `tile.showAnswer(text)` viser "It was" (lille) og svaret (stort, grønt) øverst på billedet med tyk sort kant. Ryddes i `tile.render`.
- **Number-score:** `GameSession.answer` returnerer `diff = |gættet id − rigtigt id|`; `stats.diff` er summen (lavere er bedre).
- **MC-valg:** Ved navne vælger `buildChoices` naboer efter id: 1 ned + 2 op eller 2 ned + 1 op; ved listens ender flyttes overskuddet til den anden side. Ved numre vælger `buildRandomChoices` 3 tilfældige andre fra puljen (naboer ville afsløre svaret).
- **Quick Round:** `format: "quick"` bruger fri tekst (`data-format="ft"`-layout), `GameSession` med `count: 50`, og topbaren tæller ned (`limitMs`). Når tiden løber ud, eller alle runder er besvaret, går spillet til `results` med `{ unranked: { passed, quick: true, ... }, settings }`. Intet gemmes, og der er ingen navnedialog; [x] gemmer heller ikke.
- **Leaderboard:** entries har `target` og `diff` (ældre entries uden `target` tæller som `name`). Number rangeres efter flest besvarede, så mindste `diff`, tid, dato (afbrudte spil kan ikke vinde). Se "Leaderboard pr. format".

## Spillelængde
- `config.js`: `LENGTHS` = 10 / 25 / 50 / `"full"`; `DEFAULT_SETTINGS.length = "full"`. `sanitizeSettings` validerer `length` (ukendt → `"full"`).
- Startsiden har fieldset "Game length" nederst. Det skjules (`hidden`) ved Quick Round, som har sit eget antal.
- `game.js`: `count` = længden (`undefined` ved Full). `ranked = !daily && !quick && gens.length === 1 && length === "full"`; andre spil slutter unranked med noten "Only full single-generation runs are saved". `ranking.js` og leaderboardet er uændrede.

## Silhuet
- `TARGETS` har `silhouette` (gætter altid navnet). `tag` er den korte leaderboard-label (Name / No. / Shadow), så tre segmenter kan stå ved siden af MC/FT ved 375 px.
- `tileImage.render(pokemon, visible, { silhouette })` sætter `.tile-image--silhouette` (`img { filter: brightness(0) }`) før det nye `src`, så farverne aldrig blinker. `reveal()` fjerner klassen, og `transition: filter` toner farverne frem (også ved forkert svar sammen med "It was …"). Maskerne fra sværhedsgraden ligger ovenpå som i dag.
- Ingen ledetråd (`setHint("")`). MC bruger navne-naboer, FT `answerSearch`, `textFor` giver navnet, og `rankEntries` rangerer silhuet som name på sin egen tavle.

## Daily challenge
- `core/daily.js`: `dailyKey(date)` (lokal dato "YYYY-MM-DD"), `dailySeed(key)` (32-bit FNV-1a til `createRng`), `fullResults(results)` (fylder op med forkerte til 20) og `shareText({ key, results, timeMs })` ("Poké Guess Daily … · 14/20 · 03:12" + emoji-grid i rækker á 10).
- `GameSession.history: boolean[]` (rigtigt/forkert pr. besvaret runde).
- `game.js` med `{ daily: true }`: alle generationer, `DAILY` (Easy, fri tekst, navn, 20 runder) og `createRng(dailySeed(key))`, så alle får samme rækkefølge samme dato. Ingen navnedialog eller leaderboard. Fremskridt gemmes ved start og efter hvert svar (`storage.setDaily`), så en genstart ikke kan afsløre sættet; [x] ("The rest counts as wrong") afslutter med de resterende runder som forkerte.
- `storage.js`: `getDaily()` / `setDaily({ key, results, timeMs })` under `pgg.v1.daily`.
- Startsiden: knappen "Daily challenge" (med ✓, når dagens er spillet) åbner spillet eller, når den er spillet, resultatet direkte.
- `results.js` med `{ daily }`: dato, score, tid, emoji-grid og "Share" (`navigator.share`, ellers `clipboard.writeText` med "Copied!").

## Stat duel
- `core/duel.js`: `statValue(pokemon, stat)`, `nextDuel(pool, rng)` → `{ a, b, stat }` (to forskellige, stat fra `DUEL_STATS` = speed / attack / total; lige værdier trækkes om; entries uden `stats` springes over) og `judge(duel, id)` → `{ correct, values: [a, b] }`.
- `screens/duel.js`: spørgsmål ("Which has the higher Speed?"), to artwork-kort over hinanden og "Streak n · Best m". Tryk viser begge værdier (vinderen grøn); rigtigt → næste efter `DUEL_REVEAL_MS`, forkert → "Play again"-panel. Puljen er de sidst valgte generationer (`getLastSettings().gens`). Bedste streak gemmes i `pgg.v1.duelBest` (`getDuelBest`/`setDuelBest`).
- Startsiden: knappen "Stat duel" ved siden af "Daily challenge" under "Start Game".

## Generationer
- `config.js`: `GENERATIONS = [1..9]`, `DEFAULT_GENS = [1]`.
- `main.js` indlæser alle ni generationer (`loadGenerations`) og giver routeren `ctx = { pokedex, storage }` (`pokedex[gen]` = liste sorteret efter id).
- `core/generations.js`: `poolFor(pokedex, gens)` (samlet pulje sorteret efter id), `starters(list)` (1., 4. og 7. pokémon; i gen 5 springes Victini #494 over) og `entryGens(entry)` (ældre entries uden `gens` er gen 1).
- **Startside:** scroller lodret (`overflow-y: auto` på `[data-screen="start"]`; de andre skærme scroller ikke). "Start Game" står øverst i formen, over valgene. Fieldset "Generation" øverst med 3×3 uafhængige checkbokse (`.gen-card`). Hvert kort er delt i tre lige store felter med starternes billeder og "Gen N" nederst; valgte kort har guld-glødende kant. Gen 1 er valgt som standard. "Start Game" er deaktiveret, hvis ingen er valgt. Submit sender `gens` med til `game`.
- **Spil:** puljen er `poolFor(ctx.pokedex, gens)`, så MC-naboer og fri-tekst-søgning kun bruger de valgte generationer. Kun spil med præcis én generation (og ikke Quick Round) gemmes. Spil med flere generationer slutter uden navnedialog på `results` med `{ unranked: {...} }` (samme visning som Quick Round, med noten "Only single-generation runs are saved"), og [x] gemmer intet.
- **Leaderboard:** entries har `gens`. Rækker viser `G{n}`-tag ved siden af format-tagget. Name rangeres efter andel rigtige af hele generationen (`correct/total`), vist som procent; number efter andel besvarede, så gennemsnitlig afstand pr. svar. Resultatets scorelinje er `70/151 (46%)`.

## Huskede startvalg
- `core/settings.js`: `sanitizeSettings(raw)` → `{ difficulty, format, target, gens, length }`. Hvert felt falder tilbage til `DEFAULT_SETTINGS` (Easy / MC / Name / Gen 1 / Full), hvis det mangler eller ikke er et kendt id. `gens` beholder kun tal fra `GENERATIONS`, fjerner dubletter og sorterer; tom → `DEFAULT_GENS`. Ikke-objekter giver standardvalg.
- `storage.js`: `getLastSettings()` (læser `pgg.v1.lastSettings`, renser med `sanitizeSettings`, standardvalg ved fejl) og `setLastSettings(settings)` (best-effort).
- Startsiden og leaderboardet åbner med de sidste valg.

## Leaderboard pr. format
- `ranking.js`: `rankEntries(entries, difficulty, target = "name", format = null)`. Med `format` (`mc`/`ft`) medtages kun det format; `null` medtager alle. Quick Round gemmes aldrig, så der er ingen migrering.
- `components/segmentTabs.js`: `createSegmentTabs({ options, selected, label, onSelect })`, en segmenteret kontakt med `role="tablist"` (`options` = `Array<{id, label}>`).
- `screens/leaderboard.js`: Name/No./Shadow og MC/FT side om side i én række (`.leaderboard-filters`, to `segmentTabs`), derunder sværhedsfanerne, så skærmen stadig har to fanerækker. Åbner på mål, format og sværhedsgrad fra `getLastSettings()` (Quick Round → MC).
- Format-tagget i `leaderboardList.js` er overflødigt på leaderboard-skærmen, men beholdes (samme liste bruges på results).

## Progression
- `core/progress.js`: `buildProgress(entries, sizes)` laver én tavle pr. leaderboard-tavle (`TARGETS` × MC/FT (`PROGRESS_FORMATS`) × `DIFFICULTIES` = 24). Pr. generation tæller det bedste gemte løb (`correct`, maks. generationens størrelse; number tæller præcise gæt). Tavlens total = summen over gen 1–9 / alle pokémon, så 100 % kræver 100 % i alle generationer. `overall` er summen af alle tavler. `sumProgress`, `progressPercent` (rundet ned, så 100 % kun vises ved fuldført) og `playStats` (gemte spil, samlet tid, perfekte løb).
- `screens/progress.js`: scrollbar side med "Total progression"-bar og tre stat-felter øverst, derefter pr. mål (Name/Number/Silhouette, med samlet bar) og format (MC/FT, med samlet bar) én `<details>`-række pr. sværhedsgrad. Rækken viser tavlens bar og folder ud til en bar pr. generation (`correct/total`). Data er `storage.getScores()` og generationsstørrelser fra `ctx.pokedex`.

## Interfaces
Signaturerne står i JSDoc i hvert modul. Opdatér denne fil, når adfærd, interfaces eller afhængigheder ændres.

## Vigtige regler
- Ingen scroll (undtagen startsiden, Pokédex-skærmene, team builder og progression): `100dvh` / `--app-height` styret af `visualViewport`.
- Leaderboard-entries gemmes under `pgg.v1.scores`, sidste navn under `pgg.v1.lastName`, sidste startvalg under `pgg.v1.lastSettings`, dagens daily under `pgg.v1.daily`, bedste duel-streak under `pgg.v1.duelBest` og team builder-holdet under `pgg.v1.team`.
- `unmount` skal rydde timere og listeners.

## Afhængigheder
Data fra `web/data/gen1.json` … `gen9.json` (se [data_fetcher.md](data_fetcher.md)).

## Bootstrap (`main.js`)
Starter `trackViewport()`, indlæser gen 1–9 via `loadGenerations` og opretter routeren med `ctx = { pokedex, storage }`. Fejler indlæsningen, vises "Could not load Pokémon data". Alle ni skærme (start, game, results, leaderboard, progress, duel, pokedex, pokemon, team) er ægte.

## CSS
`tokens.css` (custom properties), `base.css` (reset, `#app` med `--app-height` og safe-area-padding, ingen scroll), `components.css` (btn, icon-btn, topbar, choice-card, tabs, leaderboard-row, dialog, tile-image), `screens.css` (spilskærmens 10/50/40-grid).
