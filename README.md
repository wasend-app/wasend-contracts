# @wasend/contracts

Wire contracts of WaSend as JSON Schema 2020-12, with generated TS types and precompiled validators. Why: `docs/adr/0001-schema-first-contracts.md`. Known drift: `docs/inbox-drift.md`.

```ts
import { parseConversationPage, type Conversation } from '@wasend/contracts'
import { validateSocketFrame } from '@wasend/contracts/validators/inbox'
```

`parse<Name>(value)` returns the value or throws `ContractError` (`contract`, `path` as a JSON pointer, `errors`). Validators are generated per domain into `validators/<domain>`, so schemas referenced by several contracts (the message union) are emitted once; the whole inbox domain is about 30 KB gzipped.

## Conventions

- Ids: every id is a string. `common/id.json` is a non-empty string (internal ids, wamid, BSUID); `common/id.json#/$defs/numeric` is a digit string for Shopify and Meta ids (`shop_id`, `phone_number_id`, `shopify_customer_id`, `reference_id`, `ad_id`).
- Money: `common/money.json` is `{ amount: "1499.00", currency: "INR" }`; amount is a decimal string, never a number. Nullable as one unit (`total: Money | null`).
- Envelopes: `common/envelope.json` holds `event` (`type, shop_id, phone_number_id, occurred_at`) and `frame` (`type, seq, occurred_at`). A variant composes it with `allOf`, narrows `type` to a const and closes with `unevaluatedProperties: false`. Events, frames and `message` are discriminated by `type`; `kind` only names a timeline entity.
- Times: `common/timestamp.json`, UTC ending in `Z`.
- Pages: `parse<Page>Items(value)` (`parseConversationPageItems`, `parseTimelinePageItems`) checks the page shell, validates each item alone and returns `{ ...page, items, invalid: [{ index, error }] }`; report `invalid` to telemetry. `parse<Page>` stays the strict whole-page check for producers and tests.
- Examples: `examples/inbox/<schema>.valid.json` and `.invalid.json` map a case name to a value. They are shipped (`@wasend/contracts/examples/inbox/<schema>.valid.json`); consumers and producers run them through their own code in contract tests. `test/examples.test.ts` checks them against the schemas and that every message type, activity type, frame and event is covered.

## Add or change a schema

1. Add `schemas/<domain>/<name>.json` with `$schema`, `$id` = `https://contracts.wasend.io/<domain>/<name>.json`, `title` (the TS type name) and `x-producer` (`wasend-api` or `wasend-webhook`).
2. List every key in `required` unless it is genuinely absent sometimes; close objects with `additionalProperties: false`.
3. Nullable: `type: ["string", "null"]` for a primitive, `anyOf: [{ "$ref": ... }, { "type": "null" }]` for a ref, always with a `description` saying why it can be null.
4. Shared pieces live in `schemas/common/` (id, timestamp, phone, money, envelope, page fields); reference them with a relative `$ref`.
5. A Meta object stored verbatim may stay open only when marked `x-passthrough: "meta"`.
6. Add a valid and an invalid example under `examples/<domain>/`.
7. Run `npm run build && npm test` and commit `schemas/` and `examples/` together; `dist/` is built by CI and never committed.

## Regenerate

`npm run build` writes `dist/types/<domain>.d.ts` (json-schema-to-typescript), `dist/validators/<domain>.js` (ajv standalone, strict, bundled with esbuild so it has no runtime dependency) and `dist/index.js`/`index.d.ts`, then typechecks them.

## Branches and releases

`develop`, `staging` and `main` match the environments and are promoted together with each release (`develop → staging → main`). Every push to one of them publishes `@wasend-app/contracts@<version>-<branch>.<run>` to GitHub Packages under the dist-tag `<branch>` (`.github/workflows/publish.yml`). Consumers install it under the alias `@wasend/contracts` (`"@wasend/contracts": "npm:@wasend-app/contracts@<exact version>"`); the lockfile pins an exact version, and each environment's build upgrades to the dist-tag of its own branch before building and logs the version it got.

Installing needs a classic token with `read:packages` in `PACKAGES_TOKEN` (CI secret, Cloudflare Pages env var, and locally `export PACKAGES_TOKEN=$(gh auth token)` after `gh auth refresh -s read:packages`). Each consumer's `.npmrc` maps `@wasend-app` to `https://npm.pkg.github.com` with that token.

Expand/contract: add a field as optional first, deploy the producer, then the consumers; tighten or remove it in a later release. Never rename or retype a field in one step.
