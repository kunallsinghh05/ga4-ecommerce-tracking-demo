# Tracking plan: The Stationery

The Stationery is a made-up shop that sells pens, notebooks and desk items. This is a practice project. Every rule is a pass or fail check, and the automated tests are written from this list.

## Client questions

| Question | Events | How they answer it |
| --- | --- | --- |
| Which products do people look at but not buy? | view_item, purchase | Many views and few purchases for the same product |
| At what point between the cart and payment do people give up? | view_cart, begin_checkout, add_shipping_info, add_payment_info, purchase | Count each step and find the biggest drop |
| Which shipping option do people choose most? | add_shipping_info | Count each option |
| Does reported revenue match the shop's order list? | purchase | Match order numbers and totals |

## Rules for purchase

| ID | Rule | Protects against |
| --- | --- | --- |
| P1 | Has an order number (transaction_id) | Orders that can't be matched |
| P2 | value and shipping each match the shop's order to the cent | Revenue mismatches |
| P3 | currency is AUD | Revenue read in the wrong currency |
| P4 | The GA4 request includes the page address (page_location) | Page location not captured |
| P5 | Every order in the shop's order list has a purchase event | Missing transactions |
| P6 | Each transaction_id appears only once | Duplicated transactions |

## Common rules for the other nine events

| ID | Rule |
| --- | --- |
| C1 | Every product has item_id, item_name and price |
| C2 | currency is AUD, except on select_item, which has no currency field |
| C3 | The GA4 request includes the page address (page_location) |
| C4 | One action sends one event |
| C5 | Product quantity is never zero or below |
| C6 | No event holds a customer's name, email or address. This also covers purchase |

## Extra rules by event

| ID | Event | Rule |
| --- | --- | --- |
| E1 | view_item_list | Says which list was shown |
| E2 | view_item_list | Holds exactly as many products as the page shows |
| E3 | select_item | Says which list was clicked, matching the list shown |
| E4 | view_item | Holds exactly one product, the one on the page |
| E5 | add_to_cart | Quantity matches what the shopper chose |
| E6 | add_to_cart | value equals quantity times price |
| E7 | remove_from_cart | Only happens after that product was added |
| E8 | remove_from_cart | Each step down sends one event for one item, so 3 to 2 to 1 to deleted sends three events |
| E9 | view_cart | value equals all items added up |
| E10 | begin_checkout | Products and value match the cart at that moment |
| E11 | add_shipping_info | Says which shipping option was picked (shipping_tier) |
| E12 | add_payment_info | Says which payment type was picked (payment_type) and never holds card or account details |

## Field names

Source: <https://developers.google.com/analytics/devguides/collection/ga4/reference/events> (checked 18 December 2026). Every event carries items, and each product has item_id, item_name, price and quantity.

| Event | Fields besides items |
| --- | --- |
| view_item_list | item_list_id, item_list_name, currency |
| select_item | item_list_id, item_list_name |
| view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout | currency, value |
| add_shipping_info | currency, value, shipping_tier |
| add_payment_info | currency, value, payment_type |
| purchase | transaction_id, currency, value, shipping |

## Choices

- value covers products only. Shipping has its own field, as Google recommends.
- Google also recommends leaving tax out of value. This shop shows prices with GST included, and value uses those shown prices. A real client would need to confirm this.
- In the cart, the minus button becomes Delete when the quantity is 1, so the quantity never reaches 0.
