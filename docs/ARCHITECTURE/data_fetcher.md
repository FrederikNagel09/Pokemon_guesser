# Datahenter (Python)

Status: implementeret (trin 2). `make data` har hentet gen 1: 151 entries og 151 PNG'er (ca. 21 MB, ingen fil over 500 KB).

## Formål
Henter generationsdata fra PokéAPI og skriver `web/data/gen{n}.json` samt `web/assets/pokemon/{id}.png`. Kører lokalt via `make data`. API-svar caches i `data/cache/` (gitignored), så gentagne kørsler ikke kalder API'et igen.

## Filer
- `src/main.py`: CLI (`argparse`, `--gen`, default 1). Stier udledes af `Path(__file__)`.
- `src/pokedata/pokeapi.py`: `fetch_json(url, cache_dir)` (urllib, timeout 30 s, generisk User-Agent, disk-cache i `data/cache/`) og `download_file(url, dest)` (springer over hvis filen findes).
- `src/pokedata/build.py`: ren transformation. `species_ids`, `english_name`, `artwork_url`, `build_generation`, `write_generation_json` og `PokemonEntry` (`TypedDict`). `fetch`/`download` injiceres som `Callable`.

## Kald
`/generation/{n}` → pr. id `/pokemon-species/{id}` (navn) og `/pokemon/{id}` (official artwork).

## Output
Se datakontrakten i `implementation_plan.md` (`generation`, `pokemon[]` med `id`, `slug`, `name`, `image`), sorteret efter `id`.

## Afhængigheder
Kun stdlib. Tests i `tests/test_build.py` med fake fetch/download. `src/main.py` importerer `pokedata` direkte (scriptets mappe ligger i `sys.path`).
