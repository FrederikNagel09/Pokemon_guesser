# Pokemon Guessing APP

This application is a small pokemon guesser game.

## Setup

```bash
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\\Scripts\\Activate.ps1
pip install -e ".[dev]"
pre-commit install
```

## Commands

- Serve the web app on :8000: `make run`
- Fetch data from PokéAPI: `make data`
- Lint, format check and types: `make lint`
- Python and JS tests: `make test`
- Everything (pre-commit + lint + test): `make check`
- Auto-fix formatting and lint: `make fix`
