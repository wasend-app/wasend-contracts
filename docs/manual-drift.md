# Manual-send drift

Where the manual-send list wire (`GET` orders and abandoned checkouts, `wasend-api` -> `wasend-fe`) departs from the conventions in the README. The schema keeps today's field names and primitive types so api and fe deploy independently (expand/contract); each row is a later contract step, not a bug. Properties carrying `x-drift: "M<n>"` are exempt from the id, numeric-id and timestamp convention tests. Sources: api = `AbandonedCheckoutPresenter`, `OrderPresenter`; fe = `services/manual/contract.ts`, `types/manual.ts`.

| # | field | wire today | convention | proposed truth |
| --- | --- | --- | --- | --- |
| M1 | order `id`, `shop_id`, `shopify_customer_id`; checkout `shop_id`, `shopify_customer_id` | JSON integer (bigint columns) | digit string (`common/id.json#/$defs/numeric`) | digit string; the fe types and parsers change in the same step |
| M2 | `total_price` + `currency` / `currency_code` | decimal string beside a separate currency field | `Money` `{ amount, currency }` | `Money`; checkout list also carries no `total_presentment` because no consumer reads it |
| M3 | checkout line item `title` | nullable (`CheckoutLineItem::$title` is `?string`) | fe type and parser say non-null `string`, so one title-less line fails the whole page | fe accepts null (or the api sends an empty string); decide when the fe parser is touched |
| M4 | page `filter` | open object echoing the applied filters | closed objects | list the filter keys per list |
| M5 | order `status` | upper-case string, not an enum | enum | `CREATED PAID FULFILLED REFUNDED CANCELLED`, once production data is confirmed to hold only these |
| M6 | checkout `phone`, order `display_phone_number` | free string; the order value is `+` formatted | `common/phone.json` digits only | digits only for `phone`; `display_phone_number` is derived and dropped, the fe formats it |
| M7 | offset page shell | `items, pagination, sort, filter, last_sync_at` | cursor page `items, next_cursor, has_more` | stays offset; the manual lists are filtered, sorted and counted |
| M8 | checkout `status` | upper-case enum `ABANDONED COMPLETED RECOVERED` | lowercase enum values | lowercase; the fe `CheckoutStatus` and filters change in the same step |

Dropped from the wire (no consumer reads them): every other `abandoned_checkouts` and `orders` column, `shopify_checkout_data` keys other than `customer.firstName` and `customer.lastName`, and the order `data` keys other than the five customer and five order fields the list shows.
