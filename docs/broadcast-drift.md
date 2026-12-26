# Broadcast drift

Where the broadcast wire between wasend-api, wasend-fe and the webhook departs from the schemas in `schemas/broadcast`, `schemas/condition/condition-group.json` and `schemas/template/template-binding.json`. Properties carrying `x-drift: "B<n>"` are exempt from the convention tests. Sources are `BroadcastController`, the broadcast resources and FormRequests, `BroadcastDrafts`, `Slots`, `BindingValidator`, `ConditionValidator`, the app's `src/services/broadcast` and its form steps, and `ReportBroadcastFailureJob` in wasend-gateway.

"Fix in api" means today's output or validation does not match the schema and the api changes. "Schema allows it" means the schema already describes today's wire.

| # | field | wire today | decision |
| --- | --- | --- | --- |
| B1 | `binding` with nothing bound | `{}`, without `slots`. A `{"slots": {}}` is sent as an object. The column is nullable and `AsTemplateBinding::get` throws on a NULL row. | **Fix in api**: always send `{"slots": {}}`, so a binding has one type. The deployed app already reads it, and `TemplateModel.binding` treats empty slots like no binding. Check for NULL rows. |
| B2 | contents of `binding` | `BindingValidator` returns no error for an unknown key in the binding or a slot, a `context` that is not text, a null `param` or `fallback` (an empty string sent by the app becomes null in the middleware), a section without `title`, or a key such as `body.01`. A binding sent without a `meta_template_id` on create is not checked at all. All of it is stored and sent back. | **Fix in api**: refuse unknown keys, wrong types and malformed slot keys, store an absent key instead of null, write `title: null`, and refuse a binding without a template. |
| B3 | `tags` | `null` when never set, `[]` when the app saved none. `tags` has no rule for its items, so numbers, objects and a keyed map are stored. | **Fix in api**: always send a list, and validate `tags` as a list of strings. |
| B4 | `scheduled_at` of a draft | Create and update store the merchant's wall-clock time without reading `timezone`, then send it as UTC: 08:30 in New York comes back as `08:30Z` instead of `13:30Z`. Send converts correctly. The app does not read this value back into the form today. | **Fix in api**: store the instant. The value passes the schema, so only an api test can catch it. |
| B5 | `scheduled_at` in the update and send bodies | The app sends `YYYY-MM-DD HH:mm:ss` in the picked zone. Send checks it with `after:now`, which ignores the zone: one hour from now in New York is refused, one hour ago in Ho Chi Minh City is accepted. Send already accepts a UTC instant and handles it correctly; create and update refuse it (`date_format:Y-m-d H:i:s`). | **Fix in api**: accept a UTC instant in create and update, and compare a wall-clock time in its own zone until the app stops sending it. Then the app sends the instant. |
| B6 | `is_scheduled` | Send writes `status`, `scheduled_at` and `timezone` but not `is_scheduled`, so a broadcast scheduled straight from the form is `status: scheduled, is_scheduled: false`, and a draft with a time that is then sent now keeps `true`. | **Fix in api**: write it in `BroadcastDrafts::launch`. The value passes the schema. |
| B7 | duplicate | The copy is a draft but keeps `is_scheduled`, `timezone`, `ws_code`, `waiting_reason`, `resumes_at` and `current_step` of the original. | **Fix in api**: reset the schedule, code and waiting fields. Keeping `current_step` is right because the content is copied. The value passes the schema. |
| B8 | contents of `filters` | `ConditionValidator` accepts a group or rule without `type`, `rules` as a keyed map, unknown keys, a numeric `segment_id`, booleans in a range and list items of any type. All of it is stored and sent back. The deployed reader in the app already refuses a missing `type` and a numeric `segment_id`. | **Fix in api**: validate these in `ConditionValidator`. Segments and workflow conditions share it. |
| B9 | `ws_message` | The server copy of `ws_code`. | **Schema allows it, because** the app passes it to `formatWSCodeMessage`, which shows the server text for some codes. Drop it once every stored code has app copy. |
| B10 | `status: archived` | `BroadcastStatus` has it, and it is written only while a row is soft-deleted, which no endpoint reads. The app's list has it too. | **Schema leaves it out, because** it is never on the wire. No api change to the enum. |
| B11 | `binding.context` | The app writes it; `release-v1.5.2/0013` removed it from older rows and nothing requires it. | **Schema allows it, because** the entity of an older binding is unknown. The key is absent, never null. |
| B12 | `eligible_count`, `admitted_count` | Null until the audience is taken. The five statistics are always integers. | **Schema allows it, because** zero and not counted yet are different states. |
| B13 | delivery-failed response | `{status, halted}` without the `data` wrapper of the other endpoints. | **Schema allows it, because** the only caller, the webhook, ignores the body. |
| B14 | filter refusal | `code` is an uppercase WSCode, `error` and `details.errors` are server text, `trace_id` is absent when there is no request context. | **Schema allows it, because** this is the common error envelope (wasend-api ADR 0022) and the app lists `details.errors` as they are. |
| B15 | list `sort` and `filter` | `send_date` and `scheduled_at` name one column, as do `last_update` and `updated_at`. Filter values are the raw query strings, so an unknown status is echoed. | **Schema allows it, because** it is an echo of the request. The app sends `send_date` and `last_update`. |
| B16 | request bodies the app sends today | Create carries `step`, which the api ignores. `description` is `""` when empty. Sending now has no body. The app's types allow numeric recipient ids. | **Fix in fe**: drop `step` from create, send `description: null` and `{scheduled_at: null, timezone: null}`, and use string ids. The api already accepts all of it. |
| B17 | FormRequests | Looser than the schemas: keys the schemas require are optional, `error_code` can be null, `timezone` is any text in create and update, and ids are not checked as UUIDs before they reach a uuid column. | **Fix in api**: tighten after the app sends the new bodies, see below. |
| B18 | `meta_template_id` in fixtures | Meta ids are digits. The api tests and `contracts/broadcasts/cases.json` use values such as `tpl-1` and `META_BC_OWN`, which the schema refuses. | **Fix in api tests**: use digit ids. |

## Endpoint inventory

The response schemas validate `data` unless the table says full body. The api wraps data in `{status: true, data, message?}`; the app ignores `message`.

| Endpoint | Response type | Request body type |
| --- | --- | --- |
| GET `/v1/broadcasts` | `BroadcastPage` of `BroadcastListItem` | |
| POST `/v1/broadcasts` | `BroadcastSaved` (201) | `BroadcastCreate` |
| POST `/v1/broadcasts/audience` | `BroadcastAudience` | `BroadcastAudienceQuery` |
| DELETE `/v1/broadcasts/bulk-delete` | `BroadcastsDeleted` | `BroadcastBulkDelete` |
| GET `/v1/broadcasts/{id}` | `BroadcastDetail` | |
| PATCH `/v1/broadcasts/{id}` | `BroadcastSaved` | `BroadcastUpdate` |
| POST `/v1/broadcasts/{id}/send` | `BroadcastLaunch` | `BroadcastSend` |
| PATCH `/v1/broadcasts/{id}/cancel`, `/pause` or `/resume` | `BroadcastSaved` | |
| POST `/v1/broadcasts/{id}/duplicate` | `BroadcastSaved` (201) | |
| DELETE `/v1/broadcasts/{id}/recipients` | `BroadcastRecipientsRemoved` | `BroadcastRecipientsRemove` |
| POST `/v1/broadcasts/{id}/recipients/retry` | `BroadcastRecipientsRetried` | `BroadcastRecipientsRetry` |
| POST `/internal/broadcasts/{id}/delivery-failed` | `BroadcastDeliveryFailed` (full body) | `BroadcastDeliveryFailure`, from wasend-webhook |

Send is the one endpoint whose error details the app reads: `WS131` answers with `BroadcastFilterRefusal` as the full body. `WS06`, `WS68` to `WS71` and `WS114` carry a code and no details. FormRequest errors keep Laravel's 422 body, of which the app shows only the message.

Create accepts more than `BroadcastCreate` (schedule, filters, template and binding). The app sends only the setup step, so the rest has no contract.

## Shared schemas

`TemplateBinding` is the stored binding, and `TemplateSuggestions` is what the library proposes. Only the quick reply slot has the same shape, so only `QuickReplyBinding` is shared:

| slot | `TemplateSuggestions` | `TemplateBinding` |
| --- | --- | --- |
| text | `TextBinding`, `param` may name a media type or `coupon_code` | `BoundText`, `param` is `text`, `currency` or `date_time` |
| media | `MediaBinding`, any `param` | `BoundMedia`, `param` is `image`, `video`, `document` or `location` |
| integration | `IntegrationBinding`, `param` allowed | `BoundIntegration`, the api refuses `param` |
| products | none | `BoundProducts` |

The rules that need the template stay in `BindingValidator`: which slots exist, which type each takes, the product counts (one for a header or thumbnail, 2 to 10 for a carousel, 30 in 10 sections for a multi-product button) and the 24 character section title. `docs/messaging/template-binding.md` in wasend-api still shows a `copy_code` slot type, which the api refuses; a copy code button takes a text slot.

`ConditionGroup` compared with `src/core/condition` and `readConditionGroup` in the app:

| part | app | schema |
| --- | --- | --- |
| `operator` of a rule | any string | the operators of `Operator`, with `any_` and `all_` only where a list field takes them |
| `value` | any of the value shapes, or null, whatever the operator | the shape the operator takes, never null |
| range | bounds may be null | two bounds, never null |
| list | strings, or numbers and nulls | strings |
| relative date | `unit` is any string | `days`, `weeks`, `months` or `years` |
| `rules` | may be empty | at least one; no filter is `filters: null` |

The null and empty forms are states of the editor. The app keeps its own editing type and gets a `ConditionGroup` when the form is complete. The nesting and rule limits come from the condition schema endpoint and are not repeated here.

## Adoption

1. The api fixes B1 to B8 and B18, and proves every endpoint against the response schemas. In the same release it accepts the new request bodies while it still accepts the old ones.
2. Before the app parses strictly, check the stored `filters`, `binding` and `tags` of every environment against the schemas and repair the rows that fail. Validation only protects new writes, and `parseBroadcastPageItems` skips a bad row while `parseBroadcastDetail` throws.
3. The app replaces its parser and request types (B16).
4. The api tightens the FormRequests (B17). Until then it accepts these invalid examples: `broadcast-create` "tags with an object" (until B3), `broadcast-update` and `broadcast-send` "time without a zone", `broadcast-send` "empty body" and "blank time zone", and `broadcast-delivery-failure` "null code".

Examples come from `contracts/broadcasts/cases.json`, `contracts/conditions/cases.json` and `contracts/templates/cases.json` in wasend-api, which its tests check against the real resources and validators, with B1, B3 and B18 applied.
