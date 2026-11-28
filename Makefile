.PHONY: run check fix

run:
	python src/main.py

check:
	pre-commit run --all-files
	ruff check .
	ruff format --check .
	mypy src
	pytest

fix:
	ruff format .
	ruff check --fix .
