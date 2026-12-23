# AI shopper test

## Setup

On 21 December 2026, Claude in Chrome shopped the live site in a separate Chrome profile.

It was asked to buy one desk lamp and one thing to write with, for under $80 including shipping. It had to use the cheaper shipping option and pay by Demo invoice. Prices are in Australian dollars.

## Result

It finished without getting stuck. It placed order NN-20261221-UCJTP2 for $70.45:

| Line | Price |
| --- | --- |
| Clamp Desk Lamp | $59.00 |
| Ridge Ballpoint Pen | $4.50 |
| Standard shipping | $6.95 |
| **Total** | **$70.45** |

## In BigQuery

The order appears once as a purchase, with 63.50 revenue, 6.95 shipping and 2 items. This matches the shop's order list. Revenue covers products only, because shipping is sent in its own field. See [bigquery/RESULTS.md](bigquery/RESULTS.md).

## What it found

| | Problem | Suggested fix |
| --- | --- | --- |
| a | The cart doesn't show shipping prices, so a shopper on a budget can't see the full cost until checkout. | Show the shipping options and their prices in the cart. |
| b | The thank-you page doesn't list the items bought. | List each item, its quantity and price on the thank-you page. |
| c | The lamp is described as clamping to a desk, but the picture shows a freestanding base. | Redraw the picture with a clamp, or change the description. |
| d | The cart has no "Keep shopping" link when it has items in it. | Add a "Keep shopping" link to the cart. |
| e | On the payment step, the hover border and the selected border are the same colour, so an option can look chosen when it isn't. | Give the selected option a different colour or a tick, so it looks different from hover. |
| f | A divider line in the cart's total box looks like a row is missing. **Reported, not confirmed.** | Check the total box, and remove or move the line if it confuses. |

I haven't fixed these yet, because finishing the tracking work came first.

## Limits

This was one run with one task. It shows possible problems, not how often real shoppers would hit them.
