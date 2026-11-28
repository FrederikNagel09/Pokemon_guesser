# Project

This application is a small pokemon guesser game. It uses PokéAPI (pokeapi.co)

## Commands
- Run (serves the web app on :8000): `make run`
- Fetch data from PokéAPI: `make data`
- Full check (lint, format, types, Python + JS tests): `make check`
- Python tests only: `pytest`
- JS tests only: `node --test web/tests/`

## Structure
- `src/` - source code (entry point: `src/main.py`)
- `tests/` - pytest tests
- `scripts/` - helper scripts
- `docs/` - documentation
- `data/` - local data (gitignored)
- `docs/ARCHITECTURE/` - one `.md` per architecture component in the codebase. `overview.md` explains whats in the different files, so start there ig you need knowledge of the codebase.

## Code style
- Python 3.11+. Type hints on every function, including the return type.
- Every function has a docstring: short description, `Args:` and `Returns:` with type and shape.
- Comments as short as possible, covering what and why.
- Formatting and linting are handled by ruff, so don't hand-format.
- Run `make check` before saying a task is done.

## Architecture docs
- `docs/ARCHITECTURE/` has one `.md` file per component, indexed in `overview.md`.
- Before changing a component, read its file there.
- After changing a component's behavior, interfaces or dependencies, update its file.

## Rules
- Before renaming, moving or deleting anything, say what and why in chat, then wait for my approval.
- Never read `.env` or anything outside this repo.
- Don't add dependencies without asking.
- If my approach looks suboptimal, say so and propose an alternative before implementing.
