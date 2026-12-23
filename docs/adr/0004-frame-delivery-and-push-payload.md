# 0004 Frame delivery and the push payload

Status: accepted.

Context: after a resume the gateway replays the frames a client missed, and the client could not tell them from live ones, so it raised a notification for every replayed inbound message at once. The Web Push body had no schema: the gateway declared it by hand and the service worker read it with casts, optional fields and fallback text.

Decision:
- Frames that carry a journal entry compose `envelope.json#/$defs/journalFrame`, which adds `delivery`: `live` when fanned out as appended, `replay` when resent by a resume. Resume frames keep `$defs/frame`. A client applies every frame to its state and alerts only on `live`.
- `delivery` ships in two steps, because objects are closed and a required key cannot appear on both sides at once. Step 1: optional; clients treat a missing `delivery` as `live`, then the gateway starts sending it. Step 2, once every environment runs that gateway: `delivery` becomes required and the client drops the missing-key branch. Any later required key on a closed object follows the same two steps.
- `inbox/push-payload.json` is the Web Push body: declarative Web Push (`web_push: 8030`), every key required, snake_case ids in `data`. The gateway builds the type, the service worker parses it with `parsePushPayload` and shows nothing it made up when the body is invalid.

Consequences: step 2 is a tracked follow-up, not optional. The gateway validates every replayed entry against `SocketFrame` before sending it; an entry written under an older contract makes the resume a `resume.reset`, so a client never receives a frame it would reject. A body that fails `parsePushPayload` is a gateway bug, reported by the service worker, never patched over with default text.
