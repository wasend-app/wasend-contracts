# 0006 Write responses return the resource

Status: accepted, pilot `POST /v1/conversations/{id}/messages`.

Context: the inbox send answered `SendMessageResult {message_id, wamid, status}`. To show the sent message the app rebuilt it from its own request body (payload, media size), so the bubble the sender saw was a client-made copy of what `MessagePresenter` sends on `message.sent` and in the timeline. The copy was then swapped for the server's under a new id, which remounted the bubble and dropped its media until it reloaded. Two writers of one shape drift.

Decision:
- An endpoint that creates or changes a resource answers with that resource, in the schema every other read of it uses (`inbox/message.json` here), never an ad hoc object of ids.
- A request that stored the resource answers 2xx with it, whatever state it reached: a send Meta refused answers `201` with `status: failed` and its `failure`. An error body (wasend-api ADR 0022) means nothing was stored.
- An idempotent replay answers the resource the first request stored.
- A client merges a write response through the same path as socket frames and refetches, keyed by the identity it gave the resource (`idempotency_key` for a message, from the optimistic copy on). It never patches a resource from its own request body once the server answered.
- Replacing an existing response follows ADR 0001: consumers read both shapes for one release, the producer switches, the old schema is deleted the release after.

Consequences: `SendMessageResult` is deprecated and goes the release after. Other write endpoints move when next touched, like request bodies (ADR 0003).
