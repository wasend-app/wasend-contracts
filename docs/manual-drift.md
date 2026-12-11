# Manual-send drift

Where the manual-send list wire (`GET` orders and abandoned checkouts, `wasend-api` -> `wasend-fe`) still departs from the conventions in the README. Properties carrying `x-drift: "M<n>"` are exempt from the convention tests. Sources: api = `AbandonedCheckoutPresenter`, `OrderPresenter`; fe = `services/manual/contract.ts`, `types/manual.ts`.

| # | field | wire today | convention | proposed truth |
| --- | --- | --- | --- | --- |
| M3 | checkout line item `title` | nullable (`CheckoutLineItem::$title` is `?string`) | fe type and parser say non-null `string`, so one title-less line fails the whole page | fe accepts null (or the api sends an empty string); decide when the fe parser is touched |
| M7 | offset page shell | `items, pagination, sort, filter, last_sync_at` | cursor page `items, next_cursor, has_more` | stays offset by design; the manual lists are filtered, sorted and counted |

Dropped from the wire (no consumer reads them): every other `abandoned_checkouts` and `orders` column, `shopify_checkout_data` keys other than `customer.firstName` and `customer.lastName`, and the order `data` keys other than the four customer and five order fields the list shows.
