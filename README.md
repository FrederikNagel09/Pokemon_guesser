# project_name

[INSERT PROJECT DESCRIPTION HERE]

## Setup

```bash
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\\Scripts\\Activate.ps1
pip install -e ".[dev]"
pre-commit install
cp .env.example .env
```

## Commands

- Run tests: `pytest`
- Lint: `ruff check .`
- Format: `ruff format .`
- Type check: `mypy src`
