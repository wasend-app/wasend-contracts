# 0002 Interactive messages

Status: accepted.

Context: the inbox contract described interactive messages with one catch-all body (`header`, `action` as opaque Meta objects) plus ad hoc bodies for the cart link and catalog types. Every new type (carousel, flow, address) would have grown the catch-all, and nothing proved that what the API sends is what Meta accepts.

Decision:
- `schemas/interactive/` is its own domain, owned by wasend-api. It is the shape of the object under `interactive` in Meta's POST `/{phone-number-id}/messages` request, not of a template and not of an inbox row.
- One closed schema per Meta type: `button`, `list`, `cta_url`, `catalog_message`, `product`, `product_list`, `carousel` (media and product cards), `flow`, `location_request_message`, `address_message`, `call_permission_request`. Each has its own limits (body, footer, title lengths, item counts) taken from Meta's docs, and an `action.name` where Meta requires one.
- `interactive.json` (OutboundInteractive) is the union of the outbound types, discriminated by `type`. `interactive-reply.json` (InboundInteractive) is what the customer answers: `button_reply`, `list_reply`, `nfm_reply`, `call_permission_reply`, in the webhook shape.
- `inbox/message.json` refs both unions for `payload.interactive`; it declares no interactive body of its own. A new type is one schema here plus one line in the union.
- No `x-passthrough`: an opaque value is typed as what Meta says it is (`nfm_reply.response_json` and Flow `data` are strings).
- A rule JSON Schema cannot count (rows of all list sections at most 10, media carousel cards sharing one button kind) is written in the schema description and enforced by the producer.
- Producers in wasend-api prove their output in `tests/Contract/Interactive`; a type no producer sends yet still has valid and invalid examples here.

Consequences: the type is closed, so a field Meta adds is a change here first (consumer-first, ADR 0001). Template components are a different contract (`schemas/template`).
