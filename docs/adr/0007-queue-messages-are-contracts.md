# 0007 Queue messages are contracts

Status: accepted.

Context: gateway, telemetry, wasend-go, webhook and chatapp deploy independently. Casts at queue dispatch let producer and consumer shapes drift silently.

Decision:

- `schemas/queue/` owns the v1 `DomainEventPayload` envelope and the closed `DomainEvent` variants, discriminated by the existing `kind` field.
- Match the emitted wire and retain its casing, timestamp formats and genuine omissions. Mark provider payloads that preserve upstream fields with `x-passthrough: "meta"`. Record the current exceptions and their rollout in `docs/queue-drift.md`.
- Publish schemas and fixtures first. Deploy consumer changes before producer changes, and keep readers compatible with in-flight messages during required-field and wire-format migrations.

Consequences: the queue contract ships with generated types and validators. Consumers can replace casts in the integration task. Chatapp-only and retired legacy events sit outside `DomainEvent`.
