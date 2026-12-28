# Simulation results

These are the results of the queries in [checks.sql](checks.sql), run on 29 December 2026 against the GA4 export table `shop-analytics-518106.analytics_570876101.events_20261225` (25 December 2026).

**This is scripted data, not real shopper behaviour.** I chose the products, choices and drop-off points in advance. The results test whether the measuring is right. They say nothing about how real people shop.

## Expected against actual

The expected totals are from [PLAN.md](PLAN.md). They were written before any visit ran and committed before the BigQuery results were available.

| Measure | Expected | Actual | Match |
| --- | ---: | ---: | --- |
| NN-011 view_item | 7 | 7 | Yes |
| NN-011 purchased | 0 | 0 | Yes |
| Visitors reaching view_cart | 21 | 21 | Yes |
| Visitors reaching begin_checkout | 18 | 18 | Yes |
| Visitors reaching add_shipping_info | 16 | 16 | Yes |
| Visitors reaching add_payment_info | 14 | 14 | Yes |
| Visitors reaching purchase | 14 | 14 | Yes |
| add_shipping_info: Standard (visitors) | 10 | 10 | Yes |
| add_shipping_info: Express (visitors) | 6 | 6 | Yes |
| Purchases paid by Demo wallet | 8 | 8 | Yes |
| Purchases paid by Demo invoice | 6 | 6 | Yes |
| Purchase revenue (products only) | $507.30 | $507.30 | Yes |
| Purchase shipping | $127.30 | $127.30 | Yes |

All 28 planned visitors are in the table.

Queries 1 to 4 did not check payment type, so I added query 6 later the same day. It counts the visitors who placed an order by the payment type in their add_payment_info event: 8 for Demo wallet (8 event rows) and 6 for Demo invoice (6 event rows). Both match PLAN.md and [orders.csv](orders.csv).

## 1. Which products are viewed but not bought?

NN-011 (Stackable Letter Tray). 7 visitors viewed it and nobody bought it. Every other product was bought at least once.

| Product | Name | Visitors viewing | view_item rows | Orders containing it | Quantity bought |
| --- | --- | ---: | ---: | ---: | ---: |
| NN-001 | Ridge Ballpoint Pen | 3 | 3 | 2 | 5 |
| NN-002 | Wattle Gel Pens, 3-pack | 3 | 3 | 2 | 3 |
| NN-003 | Inkwell Fountain Pen | 2 | 2 | 2 | 2 |
| NN-004 | Fineliner Set of 6 | 2 | 2 | 2 | 2 |
| NN-005 | Gumleaf A5 Dot Grid Notebook | 3 | 3 | 2 | 3 |
| NN-006 | Pocket Lined Notebooks, 2-pack | 3 | 3 | 3 | 5 |
| NN-007 | Saltbush A4 Spiral Sketchbook | 2 | 2 | 1 | 2 |
| NN-008 | Week-to-View Desk Planner | 2 | 2 | 2 | 2 |
| NN-009 | Bamboo Pen Cup | 2 | 2 | 1 | 1 |
| NN-010 | Brass Paper Clips, Tin of 50 | 4 | 4 | 3 | 7 |
| NN-011 | Stackable Letter Tray | 7 | 7 | 0 | 0 |
| NN-012 | Clamp Desk Lamp | 3 | 3 | 2 | 2 |

The orders and quantities match the items in orders.csv for every product.

## 2. Where do people give up between the cart and payment?

7 of the 21 visitors who reached the cart left before paying: 3 at the cart, 2 after checkout opened and 2 after choosing shipping. This is what the plan set.

| Step | Visitors | Lost since the step before |
| --- | ---: | ---: |
| view_cart | 21 | |
| begin_checkout | 18 | 3 |
| add_shipping_info | 16 | 2 |
| add_payment_info | 14 | 2 |
| purchase | 14 | 0 |

## 3. Which shipping option do people choose?

Standard: 10 of the 16 visitors who chose shipping. Express: 6.

| Shipping option | Visitors | Event rows |
| --- | ---: | ---: |
| Standard | 10 | 11 |
| Express | 6 | 6 |

Standard has one more row than visitors. See [the extra row](#finding-one-add_shipping_info-recorded-twice) below.

## 4. Does revenue match the order list?

Yes. All 14 orders match orders.csv on order number, product total and shipping charge. Each was sent once: times_sent and unique_sends are both 1 for every order. All order numbers start with `NN-20261225-`.

| Order | Visit | Times sent | Revenue | Shipping |
| --- | --- | ---: | ---: | ---: |
| 5Q2HJH | G4-1 | 1 | 23.45 | 6.95 |
| 6WBJ47 | G4-5 | 1 | 33.90 | 6.95 |
| 889BT5 | G3-1 | 1 | 34.00 | 6.95 |
| B98MEX | G3-7 | 1 | 16.95 | 12.95 |
| DC4EKU | G4-6 | 1 | 72.00 | 12.95 |
| GHHFZJ | G4-3 | 1 | 79.95 | 6.95 |
| HVNN2S | G3-2 | 1 | 9.95 | 6.95 |
| JVQUK5 | G3-6 | 1 | 59.00 | 12.95 |
| LCTUJS | G4-4 | 1 | 56.00 | 12.95 |
| MMH59S | G3-4 | 1 | 14.95 | 6.95 |
| NLPKFM | G4-2 | 1 | 30.85 | 12.95 |
| WK2BPS | G4-7 | 1 | 47.80 | 6.95 |
| WS6D5A | G3-3 | 1 | 22.00 | 6.95 |
| ZD4WJV | G3-5 | 1 | 6.50 | 6.95 |
| **Total** | | **14** | **507.30** | **127.30** |

The visit column comes from orders.csv, not BigQuery.

## Finding: one add_shipping_info recorded twice

Standard has 11 add_shipping_info rows for 10 visitors. I added query 5 to checks.sql after seeing this, to find out why.

**What is known:**

- One visitor's add_shipping_info appears twice, at 13:06:27.459400 and 13:06:27.639464 Melbourne time, about 0.18 seconds apart.
- Both rows have identical batch IDs:
  - batch_page_id: 1798164375620
  - batch_ordering_id: 4
  - batch_event_index: 1
- The visitor's first-visit time, 13:06:04, matches visit G3-3 (order WS6D5A).
- No expected total is affected, because query 3 counts visitors, not rows. Order WS6D5A was sent once, with the right revenue and shipping.

**What is not proven:** the cause. This is most likely one message recorded twice, like the double add_payment_info on 21 December (see [bigquery/RESULTS.md](../bigquery/RESULTS.md)).
