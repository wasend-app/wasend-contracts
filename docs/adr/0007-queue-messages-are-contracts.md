# 0007 Queue messages are contracts

Status: accepted.

Context: gateway, telemetry, go, webhook and chatapp deploy independently. Casts at queue dispatch let producer and consumer shapes drift silently, and the first schema (v1) only recorded that drift: camelCase keys, a `kind` discriminator, Unix timestamps, empty-string ids and optional fields.

Decision:

- `schemas/queue/` owns the v2 envelope `{ v: 2, task_id, enqueued_at, event }` and every `DomainEvent`, including the chatapp-only `push.deliver`, `push.retry` and `phone.revoked`.
- The wire follows ADR 0001: snake_case keys and type names, a `type` discriminator (`message_type`/`media_type` for the provider type), RFC 3339 UTC `occurred_at`, numeric ids where Meta sends digits, null instead of empty strings, and no optional fields. Provider payloads keep their keys under `x-passthrough: "meta"`.
- Producers publish only through the core `EventBus`, which validates the envelope before sending. Consumers parse with `validateDomainEventPayload` and drop a body that breaks the contract as poison.
- Bodies already in flight as v1 are upgraded by one isolated reader shim, deleted once the queues have drained.

Consequences: core and consumers use the generated types without casts or fallbacks. A breaking change needs a new envelope version and a reader that accepts both while in-flight messages drain. `docs/queue-drift.md` records what v2 resolved.
