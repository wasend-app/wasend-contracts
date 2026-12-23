# Inbox drift

Where wasend-api, wasend-webhook and wasend-fe disagree on the inbox wire, as of the pilot. The schema takes the stricter producer-side
shape; the migration step fixes the side that differs. Sources: api = presenters, `InboxEvents`, `contracts/*/spec.md`; webhook =
`chatInbox.ts` `JournalEvent`, `inboxEventService.ts`, `messageWire.ts`, session and pair controllers; fe = `services/inbox/contract.ts`,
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
| D15 | `phone`, `display_phone_number`, `currency`, `amount` formats | spec: non-empty string; `display_phone_number` = `'+'.phone` in `ConversationPresenter` | n/a | non-empty string | `phone` digits only, `currency` `^[A-Z]{3}$`, `amount` decimal string (production matches all three: 3472/3485 phones digits, 2 empty strings already nulled by the presenter). `display_phone_number` is derived, so it is dropped; the FE formats `+` + `phone` |
| D16 | handoff and pair `expires_at`, `created_at` | n/a | unix epoch milliseconds (`pairSession.ts`, session controller) | number | `Timestamp`: RFC 3339 UTC ending in `Z`, like every other point in time; only durations (`expires_in`) stay numeric seconds |
| D17 | `checkout_abandoned` activity `amount` | `abandoned_checkouts.total_price` is `numeric`, serialised as whatever the cast yields | n/a | string | `Money` decimal string; the API casts at the presenter |
| D18 | `checkout_abandoned` `occurred_at`, failure event times | `abandoned_checkouts.abandoned_at`, `message_error_events.*_at` are `timestamp without time zone` | n/a | ISO | `Timestamp`; the API formats them as UTC `Z` at the presenter |

Not modelled: `realtime.cases.json` (Pusher shop sync events, not inbox), the `ping`/`pong` heartbeat, `POST /v1/pair/{code}/approve`.

## Final design decisions

Each row changes a producer, a consumer or both. Canonical examples are in `examples/inbox/`; the old per-repo `cases.json` copies are replaced by them.

| # | change | producer changes | consumers change |
| --- | --- | --- | --- |
| D19 | `payload` belongs to each message variant; `unsupported` has `payload: null` | api, webhook: send `null` for unsupported | fe: narrow by `type` only |
| D20 | `message.sent` event `conversation_id` required non-empty | api: never emit without a conversation | webhook: drop the null guard |
| D21 | derived fields removed: `customer.display_name`, activity `reference` and English `status`, message `content` and `last_error_message` | api: stop sending them | fe: derive display name (`name` else `+phone`), `#`+`reference_id`, label from `type`, preview from `payload`, error text from `failure.message` |
| D22 | activity `status` is the raw `AbandonedCheckoutStatus` lowercased (`pending abandoned completed recovered expired`) for `checkout_abandoned`, else null | api: send the enum value lowercased, null for orders | fe: map to label |
| D23 | every id is a string: numeric Shopify and Meta ids (`shop_id`, `phone_number_id`, `shopify_customer_id`, `reference_id`, `ad_id`, `ad_account_id`) are digit strings | api: cast `shop_id`, `shopify_customer_id`, activity `reference_id` to string | webhook: `shop_id` string; fe: `shopify_customer_id` string |
| D24 | events and frames are discriminated by `type`, not `kind` | api: rename `kind` to `type` in every event | webhook: read `type` |
| D25 | enum growth policy; activity type `other` added | api: map unknown activity types to `other` | fe, chat-fe: handle `other`, ignore unknown frame `type`, parse pages per item |
| D26 | shared envelopes: events `{type, shop_id, phone_number_id, occurred_at}`, frames `{type, seq, occurred_at}` | api: add `occurred_at` and, for read/updated/pinned events, `shop_id`; webhook: add `occurred_at` to every frame (resume frames included) | webhook: read `shop_id` from every event |
| D27 | required and nullable instead of optional: `message.status` frame `conversation_id` (required, non-null), `message.new` `contact_name`, media body keys, template header `media_url` | webhook: resolve the conversation before emitting a status frame; send `contact_name: null` for outbound; api: send every media key | fe: read null instead of absent |
| D28 | media: one nullable `url` replaces `url` and `link`; Meta `id` stays | api, webhook: write `url` | fe: `mappers.ts` stops choosing by direction |
| D29 | `Money` is `{amount, currency}`; activity `total: Money \| null` replaces `amount` and `currency` | api: one object | fe: read `total` |
| D30 | `WidgetOrigin` is `{type: "widget", widget}` with no `id` or `name` | api: rename | fe: read `widget` |
| D31 | `clicked` leaves `MessageStatus`; a click is `clicks: { button, at }[]` on the message (one entry per clicked button, first click; `button` from `message_delivery_events.meta.button`) | api: group click events per `meta.button` in `MessagePresenter` | fe: mark the clicked button in the template bubble, a null-button click under the bubble; the tick row shows delivery only |
| D32 | referral ad: `performance_url` replaced by `ad_account_id` | api: send the account id | fe: build the Ads Manager link |
| D33 | outbound interactive `header` and `action` stay `x-passthrough: meta` (WaSend builds them, the inbox does not read them: `mappers.ts` sets `buttons: []`); `cta_url`, `catalog_message`, `product` and `product_list` are separate bodies that type the button and the product ids, because the inbox draws them | none | none |
| D34 | `message.status` frame `status` never `clicked` | webhook: unchanged, Meta sends none | fe: drop `clicked` from its status type |
