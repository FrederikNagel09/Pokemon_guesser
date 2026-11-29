# Datahenter (Python)

Status: implementeret. `make data` har hentet alle 9 generationer: 1025 pokémon, artwork ≈129 MB og sprites ≈4 MB (ingen fil over 1 MB).

## Formål
Henter generationsdata fra PokéAPI og skriver `web/data/gen{n}.json`, `web/data/dex{n}.json` (Pokédex-detaljer, se [pokedex.md](pokedex.md)), `web/data/moves.json`, `web/data/items.json`, `web/assets/pokemon/{id}.png` (artwork), `web/assets/sprites/{id}.png` (96 px sprite), `web/assets/sprites/shiny/{id}.png`, `web/assets/sprites/forms/{slug}.png` (+ `forms/shiny/`) og `web/assets/items/{slug}.png`. Kører lokalt via `make data`. API-svar caches i `data/cache/` (gitignored), så gentagne kørsler ikke kalder API'et igen.

## Filer
- `src/main.py`: CLI (`argparse`, `--gen` tager en eller flere generationer, default 1–9, så `make data` henter alle). Stier udledes af `Path(__file__)`.
- `src/pokedata/pokeapi.py`: `fetch_json(url, cache_dir)` (urllib, timeout 30 s, generisk User-Agent, disk-cache i `data/cache/`) og `download_file(url, dest)` (springer over hvis filen findes).
- `src/pokedata/build.py`: ren transformation. `species_ids`, `english_name`, `artwork_url`, `sprite_url`, `type_names`, `base_stats` (rækkefølge `STAT_ORDER`), `build_generation`, `write_generation_json` og `PokemonEntry` (`TypedDict`). `fetch`/`download` injiceres som `Callable`.
- `src/pokedata/dex.py`: `DexBuilder` (memoiserede opslag på tværs af generationer) og `build_dex`, `write_dex_json`, `write_moves_json`. Se [pokedex.md](pokedex.md).
- `src/pokedata/evolution.py`: `pick_detail` og `evolution_label` (evolutionsmetode → kort label).
- `src/pokedata/forms.py`: `form_kind` (regional/mega/gmax, ellers udeladt) og `form_label` (chip-tekst).
- `src/pokedata/items.py`: `item_record`, `merge_existing` og `write_items_json`.

## Kald
`/generation/{n}` → pr. id `/pokemon-species/{id}` (navn, legendary/mythical) og `/pokemon/{id}` (artwork, typer, stats).
Pokédex-detaljer bygges af én `DexBuilder`, som `src/main.py` deler mellem generationerne. Efter alle generationer skrives `moves.json` og `items.json`, fordi de samler data på tværs. Begge flettes med en eksisterende fil, så `--gen 3` ikke sletter rækker fra andre generationer. Fejlende downloads (sprites) springes over (`null`).

## Output
`gen{n}.json`:
```json
{ "generation": 1, "pokemon": [
{"id": 1, "slug": "bulbasaur", "name": "Bulbasaur", "image": "assets/pokemon/1.png", "sprite": "assets/sprites/1.png",
 "types": ["Grass", "Poison"], "stats": [45, 49, 49, 65, 65, 45], "legendary": false, "mythical": false}
]}
```
`pokemon` er sorteret efter `id` med én entry pr. linje (læsbare diffs, lille fil); `image`/`sprite` er relative stier under `web/`. `stats` er HP, Atk, Def, SpA, SpD, Spe. `dex{n}.json` er beskrevet i [pokedex.md](pokedex.md).

## Afhængigheder
Kun stdlib. Tests i `tests/test_build.py`, `tests/test_dex.py`, `tests/test_forms_items.py` og `tests/test_main.py` med fake fetch/download. `src/main.py` importerer `pokedata` direkte (scriptets mappe ligger i `sys.path`).
