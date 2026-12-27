# Internal drift

Bodies the webhook posts to the API's `/internal` routes (ADR 0008).

| ID  | Field                                                          | Wire                                 | Convention                                  | Plan                                                                                                                    |
| --- | -------------------------------------------------------------- | ------------------------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| I1  | template-quality-update `score`                                | uppercase, as Meta spells it         | enum values in lowercase                    | stays: the value is Meta's own, like template T1                                                                        |
| I2  | template-status-update `event_at`, `disable_info.disable_date` | Unix seconds, as the API stores them | RFC 3339 `*_at` via `common/timestamp.json` | add `occurred_at` and `disable_at` consumer-first (the API accepts both), switch the webhook, then drop the Unix fields |
