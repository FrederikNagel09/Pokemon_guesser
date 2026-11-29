# Datahenter (Python)

Status: implementeret. `make data` har hentet alle 9 generationer: 1025 pokémon, artwork ≈129 MB og sprites ≈4 MB (ingen fil over 1 MB).

## Formål
Henter generationsdata fra PokéAPI og skriver `web/data/gen{n}.json`, `web/data/dex{n}.json` (Pokédex-detaljer, se [pokedex.md](pokedex.md)), `web/assets/pokemon/{id}.png` (artwork) og `web/assets/sprites/{id}.png` (96 px sprite). Kører lokalt via `make data`. API-svar caches i `data/cache/` (gitignored), så gentagne kørsler ikke kalder API'et igen.

## Filer
- `src/main.py`: CLI (`argparse`, `--gen` tager en eller flere generationer, default 1–9, så `make data` henter alle). Stier udledes af `Path(__file__)`.
- `src/pokedata/pokeapi.py`: `fetch_json(url, cache_dir)` (urllib, timeout 30 s, generisk User-Agent, disk-cache i `data/cache/`) og `download_file(url, dest)` (springer over hvis filen findes).
- `src/pokedata/build.py`: ren transformation. `species_ids`, `english_name`, `artwork_url`, `sprite_url`, `build_generation`, `write_generation_json` og `PokemonEntry` (`TypedDict`). `fetch`/`download` injiceres som `Callable`.

## Kald
Pokédex-detaljer bygges af `src/pokedata/dex.py` (`build_dex`, `write_dex_json`), som `src/main.py` kalder efter hver `gen{n}.json`.
`/generation/{n}` → pr. id `/pokemon-species/{id}` (navn) og `/pokemon/{id}` (official artwork).

## Output
`gen{n}.json`:
```json
{ "generation": 1, "pokemon": [{ "id": 1, "slug": "bulbasaur", "name": "Bulbasaur", "image": "assets/pokemon/1.png", "sprite": "assets/sprites/1.png" }] }
```
`pokemon` er sorteret efter `id`; `image`/`sprite` er relative stier under `web/`. `dex{n}.json` er beskrevet i [pokedex.md](pokedex.md).

## Afhængigheder
Kun stdlib. Tests i `tests/test_build.py` med fake fetch/download. `src/main.py` importerer `pokedata` direkte (scriptets mappe ligger i `sys.path`).
