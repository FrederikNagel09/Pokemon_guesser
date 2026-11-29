# PWA, ikoner og deploy

Status: implementeret.

## Filer
- `web/manifest.webmanifest`: name "Pokemon Guessing Game", short_name "Poké Guess", `display: standalone`, `background_color #1e1e1e`, `theme_color #c8383d`, `start_url "./"`, ikoner 192/512 (512 også som maskable).
- `web/index.html`: `manifest`, `apple-touch-icon` (180), `apple-mobile-web-app-capable`, status-bar `black-translucent` og `theme-color`.
- `web/sw.js`: versionen står i `CACHE` i `sw.js`. `install` precacher app-skallen (`SHELL`, inkl. `data/gen1-9.json`; billeder, sprites og `dex{n}.json` caches først ved brug) og kalder `skipWaiting`. `activate` sletter gamle caches og kalder `clients.claim`. `fetch` er cache-first for same-origin GET; pokémon-billeder lægges i cachen første gang de hentes. **Bump `CACHE` ved hver deploy**, ellers får brugerne ikke nye filer.
- `web/js/main.js` registrerer service workeren (kun https/localhost).
- `scripts/make_icons.py`: tegner en pokéball (rød/hvid/sort på `#1e1e1e`, 2×2 supersampling) og skriver `web/assets/icons/icon-{180,192,512}.png` med stdlib (zlib/struct). Kør `python scripts/make_icons.py`.
- `.github/workflows/pages.yml`: ved push til `main` kopieres `web/` til `_site/` med `rsync` uden `tests/` og `package.json` (de bruges kun af `node --test`), og `_site/` deployes til GitHub Pages.
- `.github/workflows/ci.yml`: Python 3.11 (som `requires-python`) og Node 22; kører `make lint test` (ruff, mypy, `pytest --cov`, `node --test 'web/tests/*.test.js'`). Lokalt kører `make check` desuden pre-commit.

## Tests
- `tests/test_make_icons.py`: gyldig PNG, størrelse og farver.
- `web/tests/sw.test.js`: parser hele `SHELL`-arrayet (så en manglende komma eller to entries på én linje ikke springes over) og tjekker, at alle filer findes, alle css/js-filer er med, der ingen dubletter er, alle `data/gen{n}.json` for `GENERATIONS` er med, og alle linjer er indrykket med 4 mellemrum. Tjekker også manifestets ikoner.

## Manuelt
Brugeren gør repoet offentligt og sætter Pages → Source = "GitHub Actions".

## Kendte begrænsninger
Billeder cachees først, når de er vist. Et billede, man ikke har set online, mangler offline.

## Afhængigheder
Kræver den færdige web-app ([web_app.md](web_app.md)).
