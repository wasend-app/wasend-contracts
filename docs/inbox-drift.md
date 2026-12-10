# Inbox drift

Where wasend-api, wasend-webhook and wasend-fe disagree on the inbox wire, as of the pilot. The schema takes the stricter producer-side
shape; the migration step fixes the side that differs. Sources: api = presenters, `InboxEvents`, `contracts/*/spec.md`; webhook =
`chatInbox.ts` `SocketEvent`, `inboxEventService.ts`, `messageWire.ts`, session and pair controllers; fe = `services/inbox/contract.ts`,
`types.ts`, `services/session/contract.ts`.

| # | field | api | webhook | fe | proposed truth |
| --- | --- | --- | --- | --- | --- |
| D1 | `message.status` frame `occurred_at` | n/a | Meta's unix-seconds string (`event.timestamp`, e.g. `"1792633470"`) | ISO timestamp, else the frame is dropped | ISO 8601; webhook converts with `timestampToIso` |
| D2 | `message.status` frame `status` | `DeliveryStatus` | typed `string`; forwards Meta's `sent\|delivered\|read\|failed\|deleted` | `DeliveryStatus` enum | `MessageStatus`; webhook drops `deleted` instead of sending it |
| D3 | `message.new` frame `conversation_id` | `message.sent` event sends `$message->conversation_id`, nullable, no guard in `EmitMessageEvent` | `string \| null`, forwarded as is | non-empty string | event: string or null; frame: non-empty string; the gateway skips fan-out when it is null |
| D4 | `failure.reason` | always sent (`MessageFailure::toArray`) | `test/contracts/messages.cases.json` copy lacks it (stale vs api) | required | required; re-copy the cases into wasend-webhook |
| D5 | `activity.type` `order_delivered` | in `ActivityType` and `activity_types` | forwards any activity | missing from `ACTIVITY_TYPES`; such activities are dropped | included |
| D6 | `message.new` frame `message` | full message | full message (`messageWire`, or the api's message) | parsed separately | full `Message`; the socket cases use a stub `{ id }` |
| D7 | `message.new` frame `contact_name` | n/a | optional string, inbound only | optional `string \| null` | optional non-empty string, never null |
| D8 | `template.rendered.header.type` | lowercased Meta format: `text image video document location` | stored as written | `text image video document` | adds `location` |
| D9 | timeline page `since` | `string \| null` | n/a | not read, not typed | required, `string \| null` |
| D10 | `sender.type` | `sender_type?->value`, null for legacy rows | always `customer` or `merchant` | enum or null | enum or null |
| D11 | media payload extra keys | spec: "extra keys are allowed and ignored" | writes Meta's fields | reads `url link caption filename` only | closed list: `id mime_type sha256 url link caption`, plus `voice` (audio), `animated` (sticker), `filename` (document) |
| D12 | Meta-authored nodes: outbound `interactive.header/action`, `nfm_reply`, `template.components/parameters` | stored verbatim | stored verbatim | not read | open objects marked `x-passthrough: meta`, the only exception to `additionalProperties: false` |
| D13 | `has_more` | boolean | n/a | `has_more === true`, anything else is false | required boolean |
| D14 | frame `seq` | n/a | journal autoincrement, starts at 1 | any integer | integer >= 1; resume `seq`/`floor` >= 0 |
| D15 | `phone`, `display_phone_number`, `currency`, `amount` formats | spec: non-empty string | n/a | non-empty string | tightened: digits only, `+` and digits, `^[A-Z]{3}$`, decimal string |

Not modelled: `realtime.cases.json` (Pusher shop sync events, not inbox), the `ping`/`pong` heartbeat, `POST /v1/pair/{code}/approve`.

## Case deviations

Each row is a `cases.json` example whose outcome under the schemas differs from its `expect`. The test fails when this list and reality
differ.

| source | file | group | case | expect | drift |
| --- | --- | --- | --- | --- | --- |
| fe | conversations | socket_events | socket message new with both windows | valid | D6 |
| fe | conversations | socket_events | socket message new without a window patch | valid | D6 |
| webhook | conversations | socket_events | socket message new with both windows | valid | D6 |
| webhook | conversations | socket_events | socket message new without a window patch | valid | D6 |
| webhook | messages | cases | text outbound failed keeps its error | valid | D4 |
| webhook | messages | cases | text outbound failed at send time carries its WSCode | valid | D4 |
| webhook | messages | cases | text outbound failed by webhook derives its WSCode from the error event | valid | D4 |
| webhook | messages | cases | text outbound failed by webhook with an unmapped code keeps Meta's text | valid | D4 |
