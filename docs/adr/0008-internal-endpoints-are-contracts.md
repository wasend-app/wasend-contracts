# 0008 Internal endpoints are contracts

Status: accepted.

Context: the webhook calls fifteen `/internal` routes of the API (template, WhatsApp account, billing, broadcast delivery failure, consent, QRA, catalog, system reply, Shopify Admin proxy). Their bodies were TS literals on one side and FormRequests on the other, with only `broadcast-delivery-failure` in a schema, so a renamed key surfaced as a 422 in production.

Decision:

- `schemas/internal/` holds every body the webhook posts to `/internal` and every answer it reads (`template-update-outcome`). They live in one domain, not the domain of each endpoint (ADR 0003), because they have one producer and one consumer and the webhook loads one validator module. `broadcast-delivery-failure` stays in `broadcast`.
- `x-producer` is `wasend-webhook` for bodies and `wasend-api` for answers. Every key is required; null says why it is absent. A body that differs by case is a `oneOf` of closed variants (`system-reply`).
- The webhook types each body with the generated type, parses a body it builds from untrusted input (`parseCatalogCart`, the template updates) and parses every answer it reads. wasend-api proves each FormRequest accepts every valid example and rejects every invalid one.
- Meta values and Unix times the API stores as they are carry an `x-drift` row in `docs/internal-drift.md`.

Consequences: a field change ships API first, as for any request body. Answers the webhook ignores (an ack or Shopify's passthrough body) get no schema.
