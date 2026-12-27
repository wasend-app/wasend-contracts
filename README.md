# @wasend/contracts

Wire contracts of WaSend as JSON Schema 2020-12, with generated TS types and precompiled validators. Why: `docs/adr/0001-schema-first-contracts.md`. Known workflow drift and endpoint coverage are in [docs/workflow-drift.md](docs/workflow-drift.md). Broadcast drift, its endpoint coverage and the shared binding and condition schemas are in [docs/broadcast-drift.md](docs/broadcast-drift.md). Manual-send and template drift are in [docs/manual-drift.md](docs/manual-drift.md) and [docs/template-drift.md](docs/template-drift.md). Queue wire drift is in [docs/queue-drift.md](docs/queue-drift.md); who subscribes to each event is `ROUTES` in wasend-gateway `packages/core/src/queue/routes.ts`. The webhook's calls to the API's `/internal` routes and their drift are in [docs/internal-drift.md](docs/internal-drift.md) (ADR 0008).

```ts
import { parseConversationPage, type Conversation } from '@wasend/contracts'
import { validateSocketFrame } from '@wasend/contracts/validators/inbox'
```

`parse<Name>(value)` returns the value or throws `ContractError` (`contract`, `path` as a JSON pointer, `errors`). Validators are generated per domain into `validators/<domain>`, so schemas referenced by several contracts (the message union) are emitted once.

## Conventions

- Ids: every id is a string. `common/id.json` is a non-empty string (internal ids, wamid, BSUID); `common/id.json#/$defs/numeric` is a digit string for Shopify and Meta ids (`shop_id`, `phone_number_id`, `shopify_customer_id`, `reference_id`, `ad_id`).
- Money: `common/money.json` is `{ amount: "1499.00", currency: "INR" }`; amount is a decimal string, never a number. Nullable as one unit (`total: Money | null`).
- Envelopes: `common/envelope.json` holds `event` (`type, shop_id, phone_number_id, occurred_at`), `frame` (`type, seq, occurred_at`) and `journalFrame` (`frame` plus `delivery`, for every frame that carries a journal entry; see `docs/adr/0004-frame-delivery-and-push-payload.md`). A variant composes it with `allOf`, narrows `type` to a const and closes with `unevaluatedProperties: false`. Events, frames and `message` are discriminated by `type`; `kind` only names a timeline entity.
- Times: `common/timestamp.json`, UTC ending in `Z`.
- Pages: `parse<Page>Items(value)` (`parseConversationPageItems`, `parseTimelinePageItems`) checks the page shell, validates each item alone and returns `{ ...page, items, invalid: [{ index, error }] }`; report `invalid` to telemetry. `parse<Page>` stays the strict whole-page check for producers and tests.
- Examples: `examples/<domain>/<schema>.valid.json` and `.invalid.json` map a case name to a value. They are shipped (`@wasend/contracts/examples/inbox/<schema>.valid.json`); consumers and producers run them through their own code in contract tests. `test/examples.test.ts` checks them against the schemas and that every message type, activity type, frame and event is covered.

## Add or change a schema

1. Add `schemas/<domain>/<name>.json` with `$schema`, `$id` = `https://contracts.wasend.io/<domain>/<name>.json`, `title` (the TS type name) and `x-producer`: who sends the value, one of `PRODUCERS` in `scripts/schemas.mjs` (the API and the gateway workers for responses and events, `wasend-fe` for a request body; see `docs/adr/0003-request-bodies.md`). Use a list for multiple producers of the same shape.
2. List every key in `required` unless it is genuinely absent sometimes; close objects with `additionalProperties: false`.
3. Nullable: `type: ["string", "null"]` for a primitive, `anyOf: [{ "$ref": ... }, { "type": "null" }]` for a ref, always with a `description` saying why it can be null.
4. Shared pieces live in `schemas/common/` (id, timestamp, phone, money, envelope, page fields); reference them with a relative `$ref`.
5. A Meta object stored verbatim may stay open only when marked `x-passthrough: "meta"`.
6. Add a valid and an invalid example under `examples/<domain>/`.
7. Run `npm run build && npm test` and commit `schemas/` and `examples/` together; `dist/` is built by CI and never committed.

## Regenerate

`npm run build` writes `dist/types/<domain>.d.ts` (json-schema-to-typescript), `dist/validators/<domain>.js` (ajv standalone, strict, bundled with esbuild so it has no runtime dependency) and `dist/index.js`/`index.d.ts`, then typechecks them.

## Branches and releases

`develop`, `staging` and `main` match the environments and are promoted together with each release (`develop → staging → main`). Every push to one of them builds `<version>-<branch>.<run>` and attaches the `npm pack` tarball to the GitHub Release `v<version>-<branch>.<run>` (`.github/workflows/publish.yml`). It also overwrites the `version` asset of the release `channel-<branch>`, so `https://github.com/wasend-app/wasend-contracts/releases/download/channel-<branch>/version` always names the newest version of that branch.

Consumers pin one immutable tarball: `"@wasend/contracts": "https://github.com/wasend-app/wasend-contracts/releases/download/v<version>/contracts.tgz"`, and the lockfile records its integrity. Each environment's build reads its channel, installs that version's tarball before building and logs the version it got. To bump locally: `yarn add @wasend/contracts@https://github.com/wasend-app/wasend-contracts/releases/download/v$(curl -fsSL https://github.com/wasend-app/wasend-contracts/releases/download/channel-develop/version)/contracts.tgz` (npm: `npm install` with the same spec).

The repo is public, so installing needs no token or `.npmrc`: a fresh clone, CI and Cloudflare Pages all install with a plain `yarn`/`npm install`. The publish job only uses the workflow's own `GITHUB_TOKEN`.

Field changes follow ADR 0001: objects are closed, so an added, renamed or retyped field ships consumer-first (this repo, then wasend-fe and wasend-chat-fe, then the producer); a request body ships wasend-api first (ADR 0003). Never rename or retype a field in one step.
