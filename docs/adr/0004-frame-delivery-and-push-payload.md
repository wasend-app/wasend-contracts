# 0004 Frame delivery and the push payload

Status: accepted.

Context: after a resume the gateway replays the frames a client missed, and the client could not tell them from live ones, so it raised a notification for every replayed inbound message at once. The Web Push body had no schema: the gateway declared it by hand and the service worker read it with casts, optional fields and fallback text.

Decision:
- Frames that carry a journal entry compose `envelope.json#/$defs/journalFrame`, which adds `delivery`: `live` when fanned out as appended, `replay` when resent by a resume. Resume frames keep `$defs/frame`. A client applies every frame to its state and alerts only on `live`; `delivery` is required.
- `delivery` shipped in two steps, because objects are closed and a required key cannot appear on both sides at once. Step 1: optional; clients treat a missing `delivery` as `live`, then the gateway starts sending it. Step 2: `delivery` becomes required and clients alert only on `live`. Both steps reach production in one release, so the gateway release merges before wasend-fe and wasend-chat-fe; out of order, clients reject every frame from the old gateway, report a contract error and refetch the inbox until the gateway deploys. Any later required key on a closed object follows the same two steps.
- `inbox/push-payload.json` is the Web Push body: declarative Web Push (`web_push: 8030`), every key required, snake_case ids in `data`. The gateway builds the type, the service worker checks it with `validatePushPayload` and shows nothing it made up when the body is invalid.

Consequences: the gateway validates every replayed entry against `SocketFrame` before sending it; an entry written under an older contract makes the resume a `resume.reset`, so a client never receives a frame it would reject. A body that fails `validatePushPayload` is a gateway bug, reported by the service worker, never patched over with default text.
