# Datahenter (Python)

Status: implementeret (trin 2). `make data` har hentet gen 1: 151 entries og 151 PNG'er (ca. 21 MB, ingen fil over 500 KB).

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
Se datakontrakten i `implementation_plan.md` (`generation`, `pokemon[]` med `id`, `slug`, `name`, `image`, `sprite`), sorteret efter `id`.

## Afhængigheder
Kun stdlib. Tests i `tests/test_build.py` med fake fetch/download. `src/main.py` importerer `pokedata` direkte (scriptets mappe ligger i `sys.path`).
