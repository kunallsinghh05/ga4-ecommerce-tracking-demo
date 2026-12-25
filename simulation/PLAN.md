# Shopper simulation plan: sim_20261225

**This is simulated data.** A script drives 28 scripted visits through the live demo shop. It tests whether the measurement (dataLayer → GTM → GA4 → BigQuery) counts what really happened. It is **not** evidence of how real shoppers behave. The products, choices and drop-off points below were picked by me in advance, not observed.

Written on 25 December 2026, before any visit was run.

## Date

The first version of this plan was for 24 December (`sim_20261224`). It was already 25 December in Melbourne when the work started, so the run moved to 25 December:

- Campaign: `utm_campaign=sim_20261225`
- BigQuery table: `shop-analytics-518106.analytics_570876101.events_20261225`
- All 28 visits run on 25 December, before midnight Melbourne time.

## How each visit runs

- Shop: <https://kunallsinghh05.github.io/ga4-ecommerce-tracking-demo/shop/>. No other site is visited.
- One visit at a time. Each one gets a fresh browser context (empty cart, empty order list, new GA4 visitor) in a **visible** Chromium window.
- Each visit starts at `index.html?utm_source=simulation&utm_medium=test&utm_campaign=sim_20261225`.
- The visitor clicks through like a person: product links on the home page or a category tab, the quantity buttons, the Cart link and the checkout buttons. There are pauses of a few seconds between actions.
- When a visit places an order, the visitor opens the shop's Order list and copies its single row into `orders.csv` before the context closes.
- After the last action the visitor waits 8 seconds, so GA4 can send its events. Then the context closes.
- Each visit is logged in `visits.csv` with its group, number, outcome and start and end times (Melbourne).
- If a visit fails, the run stops. No visit is rerun without asking first, because a rerun would change the totals.

"View" means opening a product's page (`view_item`). The home page lists every product, so NN-011 appears in `view_item_list` on every visit. That is expected and is not counted as a view.

## Trial (not part of the 28)

Two visits with `utm_campaign=sim_trial`, run first to check the script. Their results go to `trial/` and are kept out of `orders.csv` and `visits.csv`.

| Visit | Actions |
| --- | --- |
| T-1 | View NN-011 and leave |
| T-2 | NN-004 × 2 and NN-009 × 1, Express, Demo invoice, place the order |

## The 28 visits

Prices in cents: NN-001 450, NN-002 895, NN-003 3400, NN-004 1495, NN-005 1695, NN-006 995, NN-007 1950, NN-008 2200, NN-009 1295, NN-010 650, NN-012 5900. Shipping: Standard 695, Express 1295.

### Group 1: views NN-011, adds nothing (7)

| Visit | Actions |
| --- | --- |
| G1-1 to G1-7 | Open the Stackable Letter Tray (NN-011) from the home page once, then leave |

### Group 2: adds one product, leaves before paying (7)

| Visit | Product | Leaves after |
| --- | --- | --- |
| G2-1 | NN-001 × 1 | Cart |
| G2-2 | NN-005 × 1 | Cart |
| G2-3 | NN-009 × 1 | Cart |
| G2-4 | NN-002 × 1 | Checkout opens |
| G2-5 | NN-007 × 1 | Checkout opens |
| G2-6 | NN-010 × 1 | Shipping submitted: Standard |
| G2-7 | NN-012 × 1 | Shipping submitted: Express |

### Group 3: completes an order with one product (7)

| Visit | Product | Shipping | Payment | Product total | Shipping charge |
| --- | --- | --- | --- | ---: | ---: |
| G3-1 | NN-003 × 1 | Standard | Demo wallet | $34.00 | $6.95 |
| G3-2 | NN-006 × 1 | Standard | Demo invoice | $9.95 | $6.95 |
| G3-3 | NN-008 × 1 | Standard | Demo wallet | $22.00 | $6.95 |
| G3-4 | NN-004 × 1 | Standard | Demo invoice | $14.95 | $6.95 |
| G3-5 | NN-010 × 1 | Standard | Demo wallet | $6.50 | $6.95 |
| G3-6 | NN-012 × 1 | Express | Demo invoice | $59.00 | $12.95 |
| G3-7 | NN-005 × 1 | Express | Demo wallet | $16.95 | $12.95 |

### Group 4: completes an order with varied products and quantities (7)

| Visit | Products | Shipping | Payment | Product total | Shipping charge |
| --- | --- | --- | --- | ---: | ---: |
| G4-1 | NN-001 × 3, NN-006 × 1 | Standard | Demo invoice | $23.45 | $6.95 |
| G4-2 | NN-002 × 2, NN-009 × 1 | Express | Demo wallet | $30.85 | $12.95 |
| G4-3 | NN-004 × 1, NN-007 × 2, NN-010 × 4 | Standard | Demo wallet | $79.95 | $6.95 |
| G4-4 | NN-003 × 1, NN-008 × 1 | Express | Demo invoice | $56.00 | $12.95 |
| G4-5 | NN-005 × 2 | Standard | Demo invoice | $33.90 | $6.95 |
| G4-6 | NN-012 × 1, NN-010 × 2 | Express | Demo wallet | $72.00 | $12.95 |
| G4-7 | NN-006 × 3, NN-001 × 2, NN-002 × 1 | Standard | Demo wallet | $47.80 | $6.95 |

Groups 2 to 4 never open NN-011 and never buy it.

## Expected totals

Only visitors whose `page_location` contains `utm_campaign=sim_20261225` are counted.

| Measure | Expected |
| --- | ---: |
| NN-011 view_item | 7 |
| NN-011 purchased | 0 |
| Visitors reaching view_cart | 21 |
| Visitors reaching begin_checkout | 18 |
| Visitors reaching add_shipping_info | 16 |
| Visitors reaching add_payment_info | 14 |
| Visitors reaching purchase | 14 |
| add_shipping_info: Standard | 10 |
| add_shipping_info: Express | 6 |
| Purchases paid by Demo wallet | 8 |
| Purchases paid by Demo invoice | 6 |
| Purchase revenue (products only) | $507.30 |
| Purchase shipping | $127.30 |

Every one of the 14 orders should be sent once, with the product total and shipping charge shown above, and should match its row in `orders.csv`.

## Files

| File | What it holds |
| --- | --- |
| `PLAN.md` | This plan |
| `run.js` | The script that runs the visits |
| `visits.csv` | One row for each of the 28 visits |
| `orders.csv` | The 14 orders, copied from the shop's order list |
| `trial/` | The two trial visits and their order |
| `checks.sql` | BigQuery queries for the four questions |

This folder is outside `tests/`, so `npm test` and GitHub Actions never run it.
