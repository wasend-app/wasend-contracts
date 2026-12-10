# 0001 Schema-first contracts

Status: accepted, pilot domain inbox.

Context: each repo hand-writes its own reader of the same wire (`contract.ts` in wasend-fe, `cases.json` copies in wasend-webhook), and the copies drift silently (`docs/inbox-drift.md`).

Decision:
- JSON Schema 2020-12 in `schemas/<domain>/` is the single source of truth; one file per entity or frame, `$id` under `https://contracts.wasend.io/`.
- The producer owns its schema (`x-producer`); a consumer asks the producer to change it, never forks it.
- The generated TS types are the domain types; snake_case is kept. A `to*` mapper exists only for a genuinely derived model.
- Validators are precompiled ajv standalone code, so ajv never ships in a consumer bundle.
- Every key is required; a nullable value carries a `description` saying why it can be null; objects are closed (`additionalProperties: false`).
- Every point in time is `common/timestamp.json` (RFC 3339 UTC ending in `Z`); unix values are converted at the producer's boundary. Only durations are numbers, in seconds and named `*_in`.
- Every id is a string (`common/id.json`); ids issued by Shopify or Meta are digit strings (`$defs/numeric`). Money is `{amount, currency}` (`common/money.json`). Derived or presentation values (labels, `display_name`, `#`-references, message `content`) are not on the wire; the client derives them.
- Events and socket frames are discriminated by `type` and compose `common/envelope.json` (events `{type, shop_id, phone_number_id, occurred_at}`, frames `{type, seq, occurred_at}`). `kind` only names the entity of a timeline item (message or activity). Frames carry no version field; a change is additive and follows the growth policy below.
- Enum growth: a new enum value, frame or event type ships consumer-first (wasend-fe and wasend-chat-fe deployed before the producer emits it). An enum with a natural fallback has a fallback value producers map unknowns to (message type `unsupported`, activity type `other`). Socket clients ignore an unknown frame `type`. Page parsers validate per item, report invalid items to telemetry and skip them (`parseConversationPageItems`, `parseTimelinePageItems`).
- Canonical examples live in `examples/inbox/<schema>.valid.json` and `.invalid.json`; they are shipped so consumers reuse them in their contract tests.
- Distribution: this repo is public and each push to an environment branch attaches the `npm pack` tarball of `<version>-<branch>.<run>` to a GitHub Release, plus a `channel-<branch>` release whose `version` asset names the newest one. Consumers depend on the immutable tarball URL (lockfiles keep its integrity) and each environment's build installs the version its channel names. Chosen over GitHub Packages, whose npm registry demands a token from every developer, CI job and Pages build even for public packages; over the npm registry, where `@wasend` belongs to another company and publishing needs a separate account and token; and over git dependencies, which would have to build on install. Public is safe: the schemas and validators already ship inside the wasend-fe bundle every browser downloads, and secret scanning with push protection guards the repo. One channel serves the PHP tests too (wasend-api reads `node_modules/@wasend/contracts/schemas`).
- Branch per environment, as in the other repos: `develop`, `staging`, `main`, promoted together with each release (`develop → staging → main`). 
- Expand/contract: add a field as optional first, deploy the producer, then the consumers; tighten or remove it in a later release. Never rename or retype a field in one step.

Consequences: a wire change is a PR here before it is code anywhere else; `dist/` is built in CI and only exists in the published package; validators cost bundle size (see README).
