.PHONY: run data check lint test fix

run:
	python -m http.server 8000 -d web

data:
	python src/main.py

lint:
	ruff check .
	ruff format --check .
	mypy src

test:
	pytest --cov
	node --test 'web/tests/*.test.js'

check:
	pre-commit run --all-files
	$(MAKE) lint test

fix:
	ruff format .
	ruff check --fix .
