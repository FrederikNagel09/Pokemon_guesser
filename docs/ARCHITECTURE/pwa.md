# PWA, ikoner og deploy

Status: planlagt (trin 11).

## Filer
- `web/manifest.webmanifest`: name "Pokemon Guessing Game", short_name "Poké Guess", `display: standalone`, `background_color #1e1e1e`, `theme_color #c8383d`, `start_url "./"`.
- `web/sw.js`: `CACHE = 'pgg-v1'`. Precache af app-skallen, cache-first for billeder, `activate` sletter gamle caches. Versionen bumpes ved hver deploy.
- `scripts/make_icons.py`: genererer `web/assets/icons/icon-{180,192,512}.png` med stdlib (zlib/struct).
- `.github/workflows/pages.yml`: deploy af `web/` til GitHub Pages ved push til `main`.
- `.github/workflows/ci.yml`: Python-checks og `node --test web/tests/` (Node 22).

## Manuelt
Brugeren gør repoet offentligt og sætter Pages → Source = "GitHub Actions".

## Afhængigheder
Kræver den færdige web-app ([web_app.md](web_app.md)).
