# Template drift

Where the message-template wire (`wasend-api` -> `wasend-fe`, `wasend-chat-fe`) still departs from the conventions in the README. Properties carrying `x-drift: "T<n>"` are exempt from the convention tests. Sources: api = `TemplateResource`, `TemplateLibrary::present`, `TemplateQueries`; fe = `services/template/contract.ts`, `types/template.ts`.

| # | field | wire today | convention | proposed truth |
| --- | --- | --- | --- | --- |
| T1 | `status`, `category`, `parameter_format`, header `format`, button `url_type` | uppercase, as Meta spells them | enum values in lowercase | stays: the values are Meta's own and are sent back to Meta unchanged |
| T2 | `message_send_ttl_seconds` | duration named `*_seconds` | duration named `*_in` | rename when a consumer starts reading it; none does today |
