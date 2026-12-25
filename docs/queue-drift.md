# Queue drift

The v1 queue schema recorded the wire as it was. Envelope v2 (ADR 0007) removed that drift; this file keeps the record of what changed and what is still open.

## Resolved by v2

| ID  | v1 drift                                                                        | v2                                                                                                  |
| --- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| D1  | camelCase keys, `kind` discriminator, camelCase type names (`phone.nameUpdate`) | snake_case keys and type names, `type` discriminator, provider type in `message_type`/`media_type`  |
| D2  | Unix milliseconds, Unix-second strings, provider strings for time               | `enqueued_at` and every `occurred_at` are RFC 3339 UTC                                              |
| D4  | Empty strings for missing WABA/phone ids, optional `delivery_layer`             | `waba_id`/`phone_number_id` are numeric or null (Gupshup v2, sandbox); `delivery_layer` is required |
| D6  | Template status omitted `eventAt` and `disableInfo`; partial `rejectionInfo`    | `occurred_at`, `disable_info` and both `rejection_info` fields are required and nullable            |
| D9  | Click `button` and `url` optional in TS                                         | Both required; `task_id` is an opaque label                                                         |
| D10 | Legacy `QueuePayload`                                                           | Removed with the old reader                                                                         |
| D11 | `push.*` and `phone.revoked` outside `DomainEvent`                              | In `DomainEvent`; chatapp reads its own types from the core routes table                            |

## Still open

| ID  | Drift                                                                                                         | Plan                                                       |
| --- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| D3  | The phone-name normalizer drops decisions other than `APPROVED`/`REJECTED`.                                   | Add a value consumer-first when Meta sends one.            |
| D5  | `user.preference` value is a provider string; the consent job treats every value other than `stop` as opt-in. | Narrow to an enum with the producer and consumer together. |
| D7  | Gupshup publishes `suspended` and `failed` only.                                                              | Add values consumer-first.                                 |
| D8  | Media retry carries the remaining provider media fields.                                                      | Kept as passthrough; the four stripped keys are rejected.  |

## Rollout

1. Publish the contract.
2. Deploy consumers: they read v2 and upgrade in-flight v1 bodies through the shim.
3. Deploy producers (gateway, go, telemetry), which emit v2 only.
4. Delete the v1 shim once the queues hold no v1 body.
