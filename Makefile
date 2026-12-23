.PHONY: api web check

api:
	cd lendcanvas-backend && .venv/bin/lendcanvas-api

web:
	cd lendcanvas-web && npm run dev -- --host localhost --strictPort

check:
	cd lendcanvas-backend && .venv/bin/ruff check src tests scripts
	cd lendcanvas-backend && .venv/bin/ruff format --check src tests scripts
	cd lendcanvas-backend && .venv/bin/pytest -q
	cd lendcanvas-backend && .venv/bin/lendcanvas-validate --self-test
	cd lendcanvas-backend && .venv/bin/python scripts/export_contracts.py --target ../lendcanvas-web/src/generated/contracts --check
	cd lendcanvas-web && npm run test
	cd lendcanvas-web && npm run typecheck
	cd lendcanvas-web && npm run lint
	cd lendcanvas-web && npm run format:check
	cd lendcanvas-web && npm run build
