.PHONY: build test lint up down clean help
help:
	@echo "targets: build test lint up down clean"
build:
	npm ci && npm run build
test:
	npm test
lint:
	npm run lint
up:
	docker compose up -d --build
down:
	docker compose down -v
clean:
	rm -rf node_modules .next coverage playwright-report