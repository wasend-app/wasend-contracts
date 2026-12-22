# 0003 Request bodies

Status: accepted, pilot `catalog/catalog-collection-update`.

Context: the contracts covered only what the API and the webhook send. A body the app sends to the API was typed twice, a TS interface in wasend-fe and a FormRequest in wasend-api, and a rename on one side passed every test.

Decision:
- A request body is a schema like any other, in the domain of its endpoint, named `<entity>-<operation>` (`catalog-collection-update`). Its `x-producer` is the sender (`wasend-fe`); wasend-api is its consumer.
- Every key is required, as in 0001. An endpoint that takes different changes is a `oneOf` of closed variants, one per operation, each titled; no optional keys.
- wasend-fe types the body with the generated type. wasend-api proves its FormRequest accepts every valid example and rejects every invalid one.
- Field changes ship consumer-first, which for a request means wasend-api first: the API accepts the new shape before the app sends it.

Consequences: an existing endpoint gets its body schema when it is next touched, not in a sweep.
