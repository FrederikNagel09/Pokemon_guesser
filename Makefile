.PHONY: run data check fix

run:
	python -m http.server 8000 -d web

data:
	python src/main.py

check:
	pre-commit run --all-files
	ruff check .
	ruff format --check .
	mypy src
	pytest
	node --test 'web/tests/*.test.js'

fix:
	ruff format .
	ruff check --fix .
