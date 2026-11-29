# Pokédex

Status: implementeret. Separat funktion ved siden af spillet: en gitter-oversigt over alle 1025 pokémon og en infoside pr. pokémon. Virker kun online (detaljedata og sprites precaches ikke, men caches af service workeren, når de er hentet).

## Data
- `web/data/gen{n}.json`: hver entry har `sprite` (`assets/sprites/{id}.png`, 96 px; falder tilbage til `image`), `types`, `stats`, `legendary` og `mythical` (bruges af filter/sortering, stat duel og team builder uden at hente dex-data).
- `web/data/dex{n}.json` (kompakt JSON): `{ generation, pokemon: [DexEntry] }`, sorteret efter id.
  - `types: string[]`, `abilities: {name, hidden, description}[]` (`description`: engelsk `short_effect`, ellers seneste engelske flavor text, ellers ""), `catch_rate: number`, `growth_rate: string`
  - `stats: number[6]` i rækkefølgen HP, Atk, Def, SpA, SpD, Spe (`STAT_LABELS` i `config.js`)
  - `cry: string | null`: URL til `.ogg` (`cries.latest`, ellers `legacy`). Afspilles direkte; virker det ikke, deaktiveres knappen.
  - `shiny: string | null`: `assets/sprites/shiny/{id}.png`
  - `evolves: {label, item?}[]`: hvordan arten udvikler sig videre (én pr. gren, uden dubletter). `label` er et tal ved level-up ("16"), ellers fx "Fire Stone", "Trade holding Metal Coat" eller "Friendship (day)". `item` er item-slug (nøgle i `items.json`).
  - `evolution: {id, how, children[]}`: hele familiens træ; `how` er metoden, der når noden (`null` for basisarten).
  - `moves: {gen, game, level: [lvl, moveId][], tm: [nr, moveId][], hm: [nr, moveId][], tutor: moveId[], egg: moveId[]}[]`: ét sæt pr. generation med data. Level/TM/HM/egg kommer fra generationens første version group med level-up-data (`game`); tutor samles på tværs af alle generationens spil. Level 0 = lært ved udvikling. TR'er (Sword/Shield) ligger i `tm` med nummer som streng `"TR12"`.
  - `forms: Form[]`: regionale former, Mega og Gigantamax: `{slug, name, label, kind, gen, types, abilities, stats, sprite, shiny, moves?}`. `label` er chip-teksten ("Alolan", "Mega X"), `gen` formens introduktionsgeneration. Kun regionale former har `moves` (samme format); Mega/Gmax bruger basens.
- `web/data/moves.json`: `{ moveId: {name, type, class, power, accuracy, self, foe, past} }`. `class` er physical/special/status. `self`/`foe` er stat-stadier for status-moves (egne boosts netto / modstanderens fald), brugt af optimizeren. `past: {gen: [type, power, accuracy]}` kun for generationer, hvor værdierne afviger fra de nuværende (udregnet mod generationens første version group).
- `web/data/items.json`: `{ slug: {name, sprite, cost, effect, games: [{game, text}]} }` for items brugt i evolutioner; spil med samme tekst samles i én række. Sprites i `assets/items/{slug}.png`.

## Datahenter (`src/pokedata/dex.py`)
`DexBuilder(fetch, download, web_dir)` memoiserer alle opslag (`/version-group`, `/pokemon-species`, `/pokemon`, `/evolution-chain`, `/move`, `/machine`, `/ability`, `/item`, `/pokemon-form`) på tværs af generationer og samler move-id'er og item-slugs undervejs. `build_dex(gen, builder)` bygger generationens entries; `moves_table()` og `items_table()` bygger de fælles tabeller bagefter.
- `evolution_tree(node, how_of)` og `evolves(tree, id)`. Metoden vælges med `pick_detail` (`evolution.py`): PokéAPI's `is_default` vinder, ellers den nyeste version group, ellers sidste entry. (Bemærk: Leafeons liste slutter med en BDSP-entry for Moss Rock, så "sidste" alene ville være forkert.) `evolution_label` laver teksten.
- `move_sets(pokemon, groups, machine_of)`: move-sæt pr. generation; `machine_slot("tm01")` → `("tm", 1)`.
- `move_values(move, group, groups)`: type, power og accuracy i en version group (`past_values` gælder *før* sin version group). `move_effects(move)` → `(self, foe)`.
- `ability_description(ability)`. Formerne klassificeres af `forms.py`; items af `items.py`.
Tests: `tests/test_dex.py`, `tests/test_forms_items.py`.

## Web
- **`core/dex.js`:**
  - `filterPokedex(query, list)`: cifre → id-præfiks; ellers navnepræfiks, så delstreng, begge efter id; fuzzy `searchNames` kun når intet matcher direkte.
  - `genOf`, `statTotal`, `moveLevelLabel` (0 → "Evo"), `moveValueLabel` (null → "-").
  - `howLabel(how)` (rent tal → "Lv. 16", ellers labelen; null → ""), `evolvesLines(evolves)` (én linje pr. unik metode, `{text, item?}`), `evolutionStages(tree)` (træ → trin efter dybde med `{id, how}`).
  - `resolveMove(id, gen, table)`: navn, type, power og accuracy fra `moves.json`, med `past[gen]` når feltet findes; ukendt id → "Move #id".
  - `formView(dex, baseSprite, slug)`: formens typer, abilities, stats, sprite, shiny og moves (Mega/Gigantamax uden egne moves bruger basens).
  - `machineLabel("TM"|"HM", value)`: "TM01", "HM05"; TR-strenge ("TR65") uændret.
  - Tests: `web/tests/dex.test.js`.
- **`core/dexFilter.js`:** `applyFilters(pokedex, {types, flags, gen, sort, dir})` kører på `gen{n}.json`-felterne. Typer kombineres med AND, flags er all/legendary/mythical/regular, `gen` begrænser til én generation, og sort er "id", "total" eller statindeks 0–5. Lige værdier sorteres efter id. Desuden `DEFAULT_FILTER`, `sortValue`, `isFiltered` (prikken på filterknappen) og `toggleType` (højst to; en tredje erstatter den ældste). Signaturen tager hele `pokedex` (ikke en liste), så gen-filteret ikke kræver et ekstra opslag. Tests: `web/tests/dexFilter.test.js`.
- **`core/types.js`:** type-effektivitet (Gen 6+-skema med Fairy, også for ældre generationer): `effectiveness(attack, defense)`, `typeMatchups(types)` → `{weak, resist, immune}` (abilities som Levitate ignoreres), `multiplierLabel` (4×, 2×, ½×, ¼×). Tests: `web/tests/types.test.js`.
- **`services/data.js`:** `loadDex(gen)` henter `dex{gen}.json` én gang og giver `Map<id, DexEntry>`. `loadMoves()` og `loadItems()` henter `moves.json`/`items.json` med samme promise-cache (en fejl fjernes, så næste kald prøver igen). Ingen af dem precaches af service workeren, så Pokédex-detaljer kræver internet.
- **`screens/pokedex.js`:**
  - Header: tilbage → `start`, søgefelt og filterknap (tragt, `filterIcon`; guld-prik når `isFiltered`).
  - Venstre kolonne med gen-knapper 1–9; højre et scrollbart `<ol>` (sprite med `loading="lazy"`, nummer, navn og, ved stat-sortering, statværdien under navnet). Cellerne bygges én gang og genbruges.
  - Søgning anvendes oven på filteret. Enter åbner første resultat.
  - Gen-knapper: ved nummer-sortering rydder de søgningen og scroller til generationens første viste pokémon, og den aktive gen følger scrollen. Ved stat-sortering er de filtre (tryk igen fjerner filteret). Markeringen er guld i begge tilfælde.
  - Params `{ query, scrollTop, filter }` gendanner det hele.
- **`components/filterDialog.js`:** `showFilterDialog(filter, onChange)` i et info-kort: 18 type-badges (fravalgte dæmpede), Show (All/Legendary/Mythical/Regular), Sort by (Number, Total, de seks stats) og Ascending/Descending samt Reset. Ændringer slår igennem med det samme. Valg af en stat skifter til faldende; tilbage til Number giver stigende og fjerner gen-filteret.
- **`components/infoCard.js`:** `infoCard({title, icon?, body, className?})` er en fælles modal `<dialog>` (lysere grå `--color-surface-3`, min. 260px høj). Den har centreret titel over en tynd sort linje, valgfrit ikon til venstre og lille ✕ uden fokusring til højre. En tekst-body centreres lodret; en node-body scroller (maks. 60vh). ✕, Escape eller tryk på baggrunden lukker. `abilityCard.js` (`showAbilityCard`) er en tynd wrapper. `itemCard.js` (`showItemCard(item, fallbackName)`) viser sprite, effekt og beskrivelse pr. spil (`<dl>`).
- **`screens/pokemon.js`:**
  - Header med tilbage-knap (venstre) og "#id Navn" (centreret, sticky).
  - Sprite med ✨ (shiny, øverst til højre; skjult når formen ikke har shiny; valget huskes ikke) og ▶ (cry via `new Audio(dex.cry)`, nederst til højre). ▶ er markeret under afspilning og deaktiveres diskret ved fejl; unmount stopper lyden.
  - Form-chips (Normal + formernes `label`) når `forms` findes. Valg skifter sprite, typer, abilities, svagheder, stats og (regionale former) moves via `formView`. Evolutionskæden er fælles. Params `{ id, form?, back }`.
  - Infotabel: Type, Abilities (blå knapper → ability-kort), Weaknesses/Resists/Immunities, Catch rate, Growth rate, **Evolves** (`evolvesLines`; én metode pr. linje, items som blå knapper → item-kort; "-" når den ikke udvikler sig).
  - Base stats som bjælker (0–255) med Total.
  - Evolutions: trin med pile. Når alle arter i et trin deler metode, står den over pilen; ellers står den på hvert kort. Andre arter er knapper, den viste er markeret.
  - Moves: gen-knapper (seneste valgt; skjult ved kun én), "Gen N · spil" og fire faner (Level-up, TM, HM, Tutor & Egg) over en vandret `scroll-snap`-række. Swipe og faner følger hinanden. Panelerne ligger i én flex-række, så højden er fast. HM i gen 7+ viser "No HMs in this generation". Tutor-panelet noterer "All games in gen N". Valgt gen og panel bevares ved formskift.
  - Evolution-links sender samme `back` videre. En `token` forhindrer, at en langsom indlæsning tegner ind i en nyere side. Fejler `moves.json`, vises moves som "Move #id" i stedet for at hele siden fejler.
- **Startside:** Pokédex-knap (bog-ikon, `dexIcon`) øverst til venstre (`.start-header__action--left`).
- **CSS:** `screens.css` (`dex-*` inkl. `dex-filter-btn`, `dex-cell__stat`, `filter-*`, `mon-*` inkl. `mon-hero*`, `form-chip(s)`, `stat-row`, `evo-*` inkl. `evo-step`, `moves*` inkl. `moves-track`/`moves-panel`). `components.css` (`.info-card*`, `.item-card*`, `.type-badge` med farve pr. `data-type`, `.type-badge__mult`). Begge Pokédex-skærme må scrolle (undtagelse fra "ingen scroll"). `overscroll-behavior-x: contain` på move-rækken holder iOS' swipe-tilbage væk.

## Afhængigheder
Datahenteren ([data_fetcher.md](data_fetcher.md)), router/DOM-hjælpere fra web-appen ([web_app.md](web_app.md)) og `searchNames` fra `core/search.js`.
