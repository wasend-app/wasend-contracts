# 0001 Schema-first contracts

Status: accepted, pilot domain inbox.

Context: each repo hand-writes its own reader of the same wire (`contract.ts` in wasend-fe, `cases.json` copies in wasend-webhook), and the copies drift silently (`docs/inbox-drift.md`).

Decision:
- JSON Schema 2020-12 in `schemas/<domain>/` is the single source of truth; one file per entity or frame, `$id` under `https://contracts.wasend.io/`.
- The producer owns its schema (`x-producer`); a consumer asks the producer to change it, never forks it.
- The generated TS types are the domain types; snake_case is kept. A `to*` mapper exists only for a genuinely derived model.
- Validators are precompiled ajv standalone code, so ajv never ships in a consumer bundle.
- Every key is required; a nullable value carries a `description` saying why it can be null; objects are closed (`additionalProperties: false`).
- Consumers pin by git SHA: they reference `git+ssh://git@github.com:wasend-app/wasend-contracts.git#<branch>` and CI resolves it to a commit.
- Branch per environment, as in the other repos: `develop`, `staging`, `main`, promoted together with each release (`develop → staging → main`). wasend-api CI checks out the same-named branch for schema tests.
- Expand/contract: add a field as optional first, deploy the producer, then the consumers; tighten or remove it in a later release. Never rename or retype a field in one step.

Consequences: a wire change is a PR here before it is code anywhere else; `dist/` is committed so git consumers need no build; validators cost bundle size (see README).
