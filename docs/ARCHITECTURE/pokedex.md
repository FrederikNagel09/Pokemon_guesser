# Pokédex

Status: implementeret. Separat funktion ved siden af spillet: en gitter-oversigt over alle 1025 pokémon og en infoside pr. pokémon. Virker kun online (detaljedata og sprites precaches ikke, men caches af service workeren, når de er hentet).

## Data
- `web/data/gen{n}.json`: hver entry har nu også `sprite` (`assets/sprites/{id}.png`, 96 px; falder tilbage til `image`, hvis PokéAPI ikke har en sprite).
- `web/data/dex{n}.json` (kompakt JSON, skrives af `src/pokedata/dex.py`): `{ generation, pokemon: [DexEntry] }`, sorteret efter id.
  - `types: string[]`, `abilities: {name, hidden, description}[]` (`description`: engelsk `short_effect`, ellers seneste engelske flavor text, ellers ""), `catch_rate: number`, `growth_rate: string`
  - `stats: number[6]` i rækkefølgen HP, Atk, Def, SpA, SpD, Spe (`STAT_LABELS` i `config.js`)
  - `evolve_levels: number[]`: niveauer, hvor den udvikler sig ved level-up (tom = "-")
  - `evolution: {id, level, children[]}`: hele familiens træ; `level` er level-up-niveauet, der når noden (ellers `null`)
  - `moves: {gen, game, moves: [level, name, type, power, accuracy][]}[]`: level-up moves pr. generation fra generationens første version group (efter `order`) med data. Level 0 = lært ved udvikling (vises "Evo"). `type`/`power`/`accuracy` er værdierne i netop den version group (fra `past_values`); `null` power/accuracy = status-move / rammer altid (vises "-").

## Datahenter (`src/pokedata/dex.py`)
`build_dex(gen, fetch)` henter `/version-group` (generation, rækkefølge, spilnavn), `/pokemon-species`, `/pokemon`, `/evolution-chain` og engelske navne for moves og abilities (`/move/{id}`, `/ability/{id}`, memoiseret pr. kørsel; manglende engelsk navn → slug i title case). `ability_description(ability)` giver abilityens beskrivelse (whitespace samlet). `move_values(move, group, groups)` giver et moves type, power og accuracy i en version group: en `past_values`-entry gælder *før* sin version group, så den første senere entry med en ikke-`null` værdi vinder, ellers den nuværende værdi. `write_dex_json` skriver filen. Kaldes fra `src/main.py` efter `gen{n}.json`. Tests: `tests/test_dex.py`.

## Web
- **`core/dex.js`:** `filterPokedex(query, list)` (cifre → id-præfiks; ellers navnepræfiks, så delstreng, begge efter id; fuzzy `searchNames` kun når intet matcher direkte), `genOf`, `statTotal`, `moveLevelLabel`, `moveValueLabel` (null → "-"), `evolveLabel`, `evolutionStages` (træ → trin efter dybde). Tests: `web/tests/dex.test.js`.
- **`core/types.js`:** type-effektivitet (Gen 6+-skema med Fairy, også for ældre generationer): `effectiveness(attack, defense)`, `typeMatchups(types)` → `{weak, resist, immune}` (abilities som Levitate ignoreres), `multiplierLabel` (4×, 2×, ½×, ¼×). Tests: `web/tests/types.test.js`.
- **`services/data.js`:** `loadDex(gen)` henter `dex{gen}.json` én gang (promise caches; fejl fjernes, så næste kald prøver igen) og giver `Map<id, DexEntry>`.
- **`screens/pokedex.js`:** grid-layout: header (tilbage → `start`, søgefelt), venstre kolonne med gen-knapper 1–9, højre et scrollbart `<ol>` med alle pokémon (sprite med `loading="lazy"`, nummer, navn). Cellerne bygges én gang og genbruges ved filtrering. Gen-knap rydder søgningen og scroller til generationens første pokémon; den aktive gen (øverste synlige række) markeres med guld. Enter i søgningen åbner første resultat. Params `{ query, scrollTop }` gendanner tilstanden.
- **`screens/pokemon.js`:** header med tilbage-knap (venstre) og "#id Navn" (centreret, sticky). Sprite, infotabel (Type som farvede badges, Abilities (én pr. linje som blå knapper (`--color-link`); tryk åbner `showAbilityCard` fra `components/abilityCard.js`: modal `<dialog>` (lysere grå `--color-surface-3`, min. 260px høj) med centreret navn over en tynd sort linje, lille ✕ uden fokusring øverst til højre og beskrivelsen med vandret indryk, lodret centreret mellem linjen og kortets bund; ✕, Escape eller tryk på baggrunden lukker), Weaknesses (2×/4×), Resists (½×/¼×) og Immunities som badges med multiplikator, Catch rate, Growth rate, Levels up), base stats som bjælker (skala 0–255) med Total, Evolutions (trin med pile; andre arter er knapper, den viste er markeret) og level-up moves (kolonner Lv., Move, Type-badge, Pow., Acc.) med en knap pr. generation (seneste valgt; skjult ved kun én generation) og spilnavn. Params `{ id, back }`: evolution-links sender samme `back` videre, så tilbage altid går til Pokédex-oversigten med gemt søgning og scroll. En `token` forhindrer, at en langsom `loadDex` tegner ind i en nyere side.
- **Startside:** Pokédex-knap (bog-ikon, `dexIcon`) øverst til venstre (`.start-header__action--left`).
- **CSS:** `screens.css` (`dex-*`, `mon-*` inkl. `mon-ability*`, `stat-row`, `evo-*`, `moves*`), `components.css` (`.ability-card*`, `.type-badge` med farve pr. `data-type`, `.type-badge__mult`). Begge Pokédex-skærme må scrolle (undtagelse fra "ingen scroll").

## Afhængigheder
Datahenteren ([data_fetcher.md](data_fetcher.md)), router/DOM-hjælpere fra web-appen ([web_app.md](web_app.md)) og `searchNames` fra `core/search.js`.
