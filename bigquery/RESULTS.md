# BigQuery results

These are the results of the queries in [checks.sql](checks.sql), run on 23 December 2026 against the GA4 export table `shop-analytics-518106.analytics_570876101.events_20261221` (21 December 2026).

## a. Purchases

Six orders. Each was sent once. All order numbers start with `NN-20261221-`.

| Order | Times sent | Revenue | Shipping | Items |
| --- | --- | --- | --- | --- |
| 3U4CP2 | 1 | 209.45 | 12.95 | 5 |
| 7SS3X8 | 1 | 189.95 | 12.95 | 4 |
| 8NSQYS | 1 | 4.50 | 6.95 | 1 |
| JTAVXA | 1 | 17.90 | 12.95 | 2 |
| T3JQXF | 1 | 189.45 | 12.95 | 6 |
| UCJTP2 | 1 | 63.50 | 6.95 | 2 |

## b. Event counts

| Event | Count |
| --- | --- |
| view_item_list | 14 |
| select_item | 14 |
| add_to_cart | 13 |
| view_item | 12 |
| view_cart | 7 |
| add_payment_info | 7 |
| begin_checkout | 6 |
| add_shipping_info | 6 |
| purchase | 6 |
| remove_from_cart | 1 |

## c. Shipping and payment choices

| Event | Choice | Count |
| --- | --- | --- |
| add_payment_info | Demo wallet | 5 |
| add_payment_info | Demo invoice | 2 |
| add_shipping_info | Express | 4 |
| add_shipping_info | Standard | 2 |

## d. Values containing '@'

0. No email addresses were found in the event data.

## Order list comparison

7 of 7 tracked orders match the shop's order list on order number and product revenue.

- The six orders above are in the 21 December table.
- NN-20261220-X6RQAY ($18.00) is in the 20 December table.
- NN-20261218-Q5XGJG is correctly absent, because it was placed before tracking was set up.
- UCJTP2 was placed by an AI shopper (Claude in Chrome).

## Finding: one add_payment_info recorded twice

There are 7 add_payment_info rows for 6 checkouts.

Query e shows that T3JQXF's add_payment_info was recorded twice, 30 ms apart, with identical batch IDs:

- batch_page_id: 1797840713313
- batch_ordering_id: 5
- batch_event_index: 1

This is most likely one request that was recorded twice, not a bug in the shop, but this isn't proven.

Query f counts unique add_payment_info events and returns 6, one per checkout. Purchases and revenue are not affected.
