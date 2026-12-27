# Queue drift

Where the queue wire still departs from envelope v2 (ADR 0007).

## Still open

| ID  | Drift                                                                                                         | Plan                                                       |
| --- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| D3  | The phone-name normalizer drops decisions other than `APPROVED`/`REJECTED`.                                   | Add a value consumer-first when Meta sends one.            |
| D5  | `user.preference` value is a provider string; the consent job treats every value other than `stop` as opt-in. | Narrow to an enum with the producer and consumer together. |
| D7  | Gupshup publishes `suspended` and `failed` only.                                                              | Add values consumer-first.                                 |
| D8  | Media retry carries the remaining provider media fields.                                                      | Kept as passthrough; the four stripped keys are rejected.  |
| D12 | Consumers still upgrade v1 bodies through `upgradeV1Body` (gateway `packages/core/src/queue/upgradeV1.ts`).   | Delete the shim once the queues hold no v1 body.           |
