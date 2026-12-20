# dataLayer tests

These Playwright tests check the shop's dataLayer against the rules in [shop/TRACKING_PLAN.md](../shop/TRACKING_PLAN.md). They cover 22 of the 24 rules: P1, P2, P3, P5, P6, C1, C2, C4, C5, C6 and E1 to E12. P4 and C3 (page_location) need GA4 itself, so they come in a later step. One extra test checks that old ecommerce data is cleared before each event.

## How to run them

You need Node.js. Then, from the top folder of the repo:

```
npm install
npx playwright install chromium
npm test
```

The tests run in a hidden (headless) Chromium. Playwright starts a small local web server itself (`tests/serve.js`), serving the site at `http://127.0.0.1:4173/ga4-ecommerce-tracking-demo/shop/`, the same path as GitHub Pages. Requests to googletagmanager.com and google-analytics.com are blocked, so nothing is sent to the real GA4 property.

Each test starts with a fresh browser: an empty cart, no saved orders and an empty dataLayer. The tests act like a shopper. They open pages, click and type, and never call the shop's own functions. Expected prices and totals are written in the tests as plain numbers.

## What each file covers

| File | What it covers |
| --- | --- |
| `purchase.spec.js` | P1, P2, P3, P5, P6: the purchase event's order number, value, shipping and currency, matched against the shop's order list, and no second purchase on refresh |
| `common.spec.js` | C1, C2, C4, C5, C6: rules for every event, including product fields and prices, currency, one action sending one event, quantities, and no personal details |
| `events.spec.js` | E1 to E12: the extra rules for each event, such as list names, product counts, quantities, values, shipping tier and payment type |
| `extra.spec.js` | EXTRA: `{ ecommerce: null }` comes directly before each of the 10 events |
| `helpers.js` | Shared setup (blocking Google, recording the dataLayer) and shopper actions such as adding to cart and checking out |
| `serve.js` | The local web server |

Every test name starts with the rule it checks, for example "P6: refreshing or reopening the thank-you page sends no second purchase".

## Deliberate breaks

To prove the tests can fail, the tracking code was broken on purpose in a separate copy of the shop, one break at a time, and the whole test suite was run against each one. The shop's real code was never changed. All 13 breaks were caught.

| Break | Tests that failed |
| --- | --- |
| purchase value includes shipping | P2, P5 |
| purchase sent again every time the thank-you page loads | P6 |
| purchase currency is USD | C2, P3 |
| view_item_list leaves out the last product | C1, E2 |
| select_item gets a currency field | C2, C6 |
| add_to_cart value ignores the quantity | E6 |
| add_to_cart quantity is always 1 | E5, E6 |
| Delete also sends an add_to_cart with quantity 0 | C5, E7, E8 |
| view_cart is sent again on every quantity change | C4, E7, E8, E9 |
| shipping_tier is always "Standard" | E11 |
| NN-003 has the wrong price ($35.00) everywhere | C1, E8, E9, E10, P2 |
| no `{ ecommerce: null }` before events | EXTRA |
| purchase includes a customer email field | C6 |

## Remaining weak spots

These are places where a test could pass even though the tracking is wrong, or things the tests don't cover.

1. **The expected prices came from the shop itself.** The tracking plan doesn't list prices, so the prices in the tests were copied from the shop's current product data. The tests catch a price that changes, but not one that was wrong from the start.
2. **C6 can't see personal details inside an allowed field.** It blocks any `@` and any field the plan doesn't list, but it couldn't tell if a customer's name ended up inside an allowed field such as `item_name`. The shop collects no personal details today.
3. **C4 only covers the actions it lists.** It doesn't check the browser's Back and Forward buttons, typing into the quantity picker, or opening a product in a new tab with Cmd-click or middle-click.
4. **E7 only looks within one browser session.** If a cart was saved from an earlier visit, a remove with no add in the same session wouldn't be flagged.
5. **P6 only checks one browser.** The record of purchases already sent lives in the browser. A different browser, or one with cleared storage, would send the purchase again. That's by design, but it isn't tested.
6. **The tests check the dataLayer, not GA4.** GTM is blocked, so these tests don't prove that GTM forwards the events or that GA4 receives them correctly. P4 and C3 come later.
7. **The double-click is simulated.** Playwright's double-click hits the same guard a real one would, but it isn't a real mouse or touch.
8. **Only Chromium is tested.** The tests don't run in Safari or Firefox, or on a real phone.
