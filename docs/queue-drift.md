# Queue drift

The queue v1 contract follows the JSON bodies emitted by the gateway monorepo and wasend-go. In the table, **Meta** means the gateway controller feeding `packages/core/src/events/normalizer.ts`, **Gupshup** means `apps/gateway/src/controllers/gupshupController.ts`, and **Telemetry** means `apps/telemetry/src/clicks.ts`. Webhook routes are registered in `consumers/wasend-webhook/src/pipeline/router.ts`. Chatapp routes are in `consumers/wasend-chatapp/src/events/router.ts`. The binding names come from `apps/gateway/src/events/subscriptions.ts` and the outbound queue calls.

| Kind | Producer and route | Webhook pipeline | Chatapp handler | Wire detail |
| --- | --- | --- | --- | --- |
| `message.status` | Meta `fromMessages` and `fromStandby`, Gupshup v2/v3, gateway sandbox → status queue and chatapp RPC or fallback queue | MessageStatus | `inboxEvent.status` | D2, D4 |
| `message.incoming` | Meta `fromMessages` and `fromStandby` → webhook admission RPC and chatapp RPC, each with queue fallback | IncomingMessage calls admission on queue fallback | `inboxMessage.receive` | D4 |
| `message.admitted` | Webhook `services/admission.ts` → incoming queue | IncomingMessage processes the admitted event | — | Adds `shopId` to the inbound fields after admission. |
| `lead.capture` | Webhook `services/admission.ts` via `leadCaptureEvent` → incoming queue | LeadCapture | — | Sent when a contact was resolved. Carries the resolved `acquisition` so a retry uses the same source. |
| `user.preference` | Meta `fromUserPreferences` → preference queue | UserPreference | — | D2, D5 |
| `template.status` | Meta `fromTemplateStatus` → template queue | TemplateStatus | — | D2, D6 |
| `template.components` | Meta `fromTemplateComponents` → template queue | TemplateComponents | — | Carries the WABA and stringified template id. |
| `template.quality` | Meta `fromTemplateQuality` → template queue | TemplateQuality | — | Missing previous quality score becomes null. |
| `template.category` | Meta `fromTemplateCategory` → template queue | TemplateCategory | — | The new category is mapped. Previous and corrected categories are forwarded or null. |
| `account.update` | Meta `fromAccountUpdate` → general queue | AccountUpdate | — | Requires webhook entry time and emits `eventTime` as UTC. Keeps the provider ban date format and original change under `raw`. |
| `business.capability` | Meta `fromBusinessCapability` → general queue | BusinessCapability | — | Limits are numbers or null, independently. |
| `business.username` | Meta `fromBusinessUsername` → general queue | BusinessUsername | — | An absent display phone becomes an empty string. Deleted or missing username becomes null. |
| `phone.quality` | Meta `fromPhoneNumberQuality` → general queue | PhoneNumberQuality | — | Tier prefers the daily conversation limit, then the current limit, then null. Missing event becomes an empty string. |
| `phone.nameUpdate` | Meta `fromPhoneNumberNameUpdate` → general queue | PhoneNumberNameUpdate | — | D3 |
| `user.idUpdate` | Meta `fromUserIdUpdate` → general queue | UserIdUpdate | — | Filters entries without both previous and current BSUIDs. Sends only non-empty batches. |
| `bsp.statusChange` | Gupshup `handleStatusChange` → general queue | BspStatusChange | — | D7 |
| `coexistence.history` | Meta `fromHistory` → general queue | CoexistenceHistory | — | Missing phase, order and progress become zero. Threads have projected keys and verbatim messages. |
| `coexistence.mediaAsset` | Meta `fromHistory` → general queue | CoexistenceMedia | — | Uses the first non-empty source in order, `messages` then `message_echoes`. |
| `coexistence.mediaRetry` | Chatapp `services/inboxMessageService.ts` → webhook general queue | CoexistenceMediaRetry | — | D8 |
| `message.echo` | Meta `fromMessageEchoes` → chatapp RPC or fallback queue | — | `inboxMessage.echo` | Sends a non-empty array of verbatim SMB echoes. |
| `ad.status` | Meta `fromAdWebhook` → general queue | AdStatus | — | Carries `status_name` or the synthetic `WITH_ISSUES` status. |
| `ad.status_changed` | Meta `fromAdWebhook` → general queue | AdStatusChanged | — | A field-change notification carries only `objectId`. Webhook resolves the effective status. |
| `catalog.batch_finished` | Meta `fromCatalogWebhook` → general queue | CatalogBatchFinished | — | Emits only finished batches and carries only `catalogId`. |
| `message.clicked` | Telemetry `recordClicks` and wasend-go `src/links.ts` `reportClick` → status queue | MessageClicked | — | D2, D9 |
| `order.converted` | Telemetry `recordConversions` → status queue | OrderConverted | — | D2, D9 |

| # | Drift | Queue v1 contract and follow-up |
| --- | --- | --- |
| D1 | ADR 0001 prefers snake_case and a `type` discriminator. The queue sends camelCase fields such as `taskId`, `enqueuedAt` and `phoneNumberId`, the `kind` discriminator, plus existing keys such as `delivery_layer`. | Preserve wire spelling, discriminator and kind literals in v1. Treat snake_case as a later wire migration. Coordinate any discriminator change with all readers and publishers. |
| D2 | Time formats vary. The envelope uses Unix milliseconds. Message status and inbound timestamps use Unix-seconds strings; preference timestamps are stringified or null. Template `eventAt` is Unix seconds and `disable_date` may be a number or a numeric string. Ban dates are upstream strings. Telemetry forwards the checkout time as provided, including UTC minute precision or fractions longer than six digits. | Keep these formats in v1. Reuse the common UTC timestamp for account updates and clicks and for canonical checkout times. Normalize the remaining producers to UTC in a later wire migration. |
| D3 | The phone-name normalizer uppercases the decision, drops other values, and maps missing, empty or `NONE` rejection reason to null. | Accept `APPROVED` and `REJECTED` as emitted. |
| D4 | Meta and Gupshup v3 forward provider objects. Gupshup v2 adapts status and pricing, and sandbox emits synthetic pricing and a partial `raw`. V2 and sandbox emit empty WABA and phone ids. Meta and v3 default missing phone metadata to empty strings. Meta and sandbox omit `delivery_layer`; Gupshup emits it and billing defaults an omission to Meta. Status and incoming message type are provider strings despite the gateway casts. | Keep open provider payloads under `x-passthrough: "meta"`, allow these empty strings and preserve the optional layer. Keep status and message type strings open. Gupshup v3 casts its input without runtime validation, so malformed provider input has no proven additional shape. |
| D5 | The preference normalizer casts any provider string to `stop\|resume`. The marketing consent job treats `stop` as opt-out and every other value as opt-in. | Validate the string published today. Resolve the handling of unrecognized values with the producer and consumer before narrowing it to an enum. |
| D6 | Template status omits `eventAt` when entry time is absent and `disableInfo` when disable data is absent or null. The projected `rejectionInfo` can be null, empty or partial, with nullable inner strings. | Keep genuine omissions optional and retain nulls where the producer emits them. Preserve the forwarding behavior in UpdateTemplateStatus. |
| D7 | The Gupshup handler publishes `suspended` and `failed` and always sends `resetOnboarding: false`. The gateway type also declares `revoked` and allows a true reset. | Contract the current publisher values. Add other values consumer-first when a producer needs them. |
| D8 | Chatapp's retry media comes from a Meta echo. It strips `id`, `url`, `sha256` and `mime_type` and copies the remaining provider fields. Webhook resolves `assetId` to fresh hosting metadata. | Close the retry event and mark the retained provider fields as passthrough. Validate that the four stripped keys are absent. |
| D9 | Both click producers send `button` and `url` despite the optional TS declarations. The button may be null. Go uses a UUID event id and embeds it in `taskId`. Telemetry builds click and order event ids from their source data and uses the core envelope's time-based `taskId`. | Require both click fields. Treat `taskId` as an opaque logging label and keep attribution by `wsclid`. |
| D10 | The legacy `QueuePayload` type describes `{ taskId, topic, data }`. No current writer in the inspected gateway, webhook, chatapp, telemetry, wasend-go, API or FE paths emits it. `readEvent` explicitly rejects it as poison. | Retire the legacy type with the old reader in the integration task. The v1 schema covers the current envelope only. |
| D11 | `CHATAPP_MESSAGES` also carries `push.deliver`, `push.retry` and `phone.revoked`. These are declared in `ChatEvent` outside the core `DomainEvent` union. | Keep their current routing during integration. Chatapp needs a reader that accepts its own event set before it can replace `readEvent<ChatEvent>` across the queue. |

## Rollout order

1. Publish the queue schemas and fixtures from contracts first.
2. In the integration task, use the fixtures to verify the readers and all writer paths. Adopt the parser on webhook and on the DomainEvent paths of chatapp, preserving separate handling for the three chatapp-specific kinds. Queue and RPC dispatch share the event shape. The queue reader also validates the envelope.
3. After the readers are deployed, switch gateway, webhook admission, chatapp media retry, telemetry and wasend-go to generated types and producer-side validation. Compare old and new reader behavior for poison messages, including queued v1 messages, before removing casts.
4. For later wire changes, deploy readers that accept both old and new forms before changing writers. Introduce required fields in two steps, tolerating absence first and requiring them after all writers and in-flight messages have moved. Keep the same order for snake_case and timestamp changes.
