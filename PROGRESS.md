2026-12-18: Step 1 done. GA4 property "Demo Shop" linked to a BigQuery sandbox project, daily export, Sydney.
2026-12-18: Step 2 done. Public repo created and placeholder shop live on GitHub Pages.
2026-12-18: Step 3 done. Tracking plan written for 10 events, with 24 pass or fail rules.
2026-12-18: Step 4 done. Demo shop built with 12 products, cart, two-step checkout and its own order list. 55 automated checks passed.
2026-12-19: Step 5 done. dataLayer pushes added for all 10 events. 95 automated checks passed.
2026-12-19: Step 6 done. GTM container GTM-W57FRSBS is live with a GA4 base tag, and page views are confirmed in DebugView. Bot check: GA4 Realtime showed the visible browser visit but not the hidden one, so test orders will run in a visible window.
2026-12-20: Step 7 done. GTM sends the six product and cart events to GA4, using one GA4 event tag and one regex trigger.
2026-12-20: Step 8 done. The same tag sends the checkout events and purchase. A test purchase arrived in GA4 DebugView with its order number, AUD 18.00 value and 6.95 shipping.
2026-12-20: Step 9 done. GTM version 3 is published and exported to gtm/.
2026-12-20: Step 10 done. Saturday's events are in BigQuery, which kept both visible robot visits and neither hidden one. 23 Playwright tests cover 22 of the 24 rules, and 13 of 13 deliberate breaks were caught.
2026-12-20: Step 11 done. 32 tests now cover all 24 rules, including the page address in the GA4 requests. 17 of 17 deliberate breaks were caught in total.
2026-12-20: Step 12 done. GitHub Actions runs all 32 tests on every push. Three runs in a row passed, taking about 1 minute 20 seconds each.
2026-12-21: Step 13 done. Duplicated and missing transactions were planted in separate pull requests, and the tests caught both.
2026-12-21: Step 14 done. Missing page location and a revenue mismatch were planted the same way, and the tests caught both. All four planted faults are caught.
2026-12-21: Step 15 done. Five test orders placed by hand and one by an AI shopper (Claude in Chrome), covering both shipping options and both payment types.
2026-12-23: Step 16 done. BigQuery checks show 6 orders, each sent once with the right revenue and shipping, and no email addresses found. One add_payment_info was recorded twice and is handled by counting unique events.
2026-12-23: Step 17 done. All 7 tracked orders match the shop's order list.
2026-12-23: Step 18 done. README rewritten and AI shopper summary added.
2026-12-25: Step 19 done. A script ran 28 planned visits through the live shop, with the expected totals written first.
2026-12-29: Step 20 done. Simulation results checked in BigQuery, and all expected totals the queries check matched. One extra add_shipping_info row is most likely one message recorded twice.
2026-12-29: Step 21 done. The shop was renamed to The Stationery. The NN- codes in product IDs and order numbers were kept.
2026-12-29: Step 22 done. One more BigQuery query checked payment type in the simulation: 8 Demo wallet and 6 Demo invoice, as expected. All 13 expected totals have now been checked and match.
