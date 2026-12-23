# Tests

These Playwright tests check the shop's tracking against the rules in [shop/TRACKING_PLAN.md](../shop/TRACKING_PLAN.md). Together they cover all 24 rules. There are two kinds:

- **dataLayer tests** (23 tests): what the shop pushes to the dataLayer. Google Tag Manager is blocked in these, so nothing is sent anywhere.
- **GA4 request tests** (9 tests): what the real GTM container (GTM-W57FRSBS) sends on to GA4. These load the real container, but every GA4 request goes to a fake GA4 server on your own computer, so no test data reaches the real GA4 property.

## How to run them

You need Node.js, `openssl` (already on macOS and on Linux, including GitHub Actions) and an internet connection. Then, from the top folder of the repo:

```
npm install
npx playwright install chromium
npm test
```

The tests run in a hidden (headless) Chromium. Playwright starts a small local web server itself (`tests/serve.js`), serving the site at `http://127.0.0.1:4173/ga4-ecommerce-tracking-demo/shop/`, the same path as GitHub Pages.

Each test starts with a fresh browser: an empty cart, no saved orders and an empty dataLayer. The tests act like a shopper. They open pages, click and type, and never call the shop's own functions. Expected prices and totals are written in the tests as plain numbers.

**The GA4 request tests depend on Google's servers and on the live GTM container.** They download the real container (`gtm.js`) and Google's tag library from www.googletagmanager.com every time. If Google is unreachable, or the published container changes (for example a new trigger, tag or measurement ID), these tests can fail even though the shop is fine.

## What each file covers

| File | What it covers |
| --- | --- |
| `purchase.spec.js` | P1, P2, P3, P5, P6 in the dataLayer: the purchase event's order number, value, shipping and currency, matched against the shop's order list, and no second purchase on refresh |
| `common.spec.js` | C1, C2, C4, C5, C6 in the dataLayer: product fields and prices, currency, one action sending one event, quantities, and no personal details |
| `events.spec.js` | E1 to E12 in the dataLayer: list names, product counts, quantities, values, shipping tier and payment type |
| `extra.spec.js` | EXTRA: `{ ecommerce: null }` comes directly before each of the 10 events |
| `ga4-requests.spec.js` | The GA4 requests GTM sends: P4 and C3 (the page address), each event reaching GA4 exactly once, the measurement ID, purchase matching the order list, other events matching the dataLayer, no second purchase on refresh, no email address and no form events. Also NET, the safety check described below |
| `fake-ga4.js` | The fake GA4 server, the throwaway certificate, and the reader for Chrome's network log |
| `helpers.js` | Shared setup for the dataLayer tests (blocking Google, recording the dataLayer) and shopper actions such as adding to cart and checking out |
| `serve.js` | The local web server for the shop |

Every test name starts with the rule it checks, for example "P4: the purchase request includes the page address (dl), and it is the thank-you page". Tests that check something beyond a single rule start with EXTRA, NET or GA4-.

### The GA4 request tests

| Test | What it checks |
| --- | --- |
| P4 | The purchase request includes `dl`, and it is the thank-you page with its order number |
| C3 | Each of the other nine events includes `dl`, and it is the page the event happened on |
| GA4-COUNT | Each of the 10 events reaches GA4 exactly as many times as it was pushed to the dataLayer, with the same name |
| GA4-ID | Every GA4 request goes to G-MWX6C6VXP6 and no other measurement ID |
| P2 (GA4) | The purchase request's order number, value, currency, shipping and products match the shop's order list, and the hand-worked totals |
| GA4-MATCH | For the other nine events, currency, value and products match the dataLayer push |
| P6 (GA4) | Refreshing the thank-you page sends a second page view but no second purchase |
| C6 (GA4) | No request holds an email address, and no form_start or form_submit event is sent |
| NET | With nowhere to send them, every GA4 request fails, and Chrome's network log shows nothing got an answer from a real server |

## How test data is kept away from the real GA4

Playwright can intercept a page's requests, but not reliably the ones sent as a page closes. Early on, a few of those may have slipped past and reached GA4. A BigQuery check on 21 December found 0 events from the local test address. So these tests block at a lower level:

1. **Block by default.** The test browser is told that every web address lives on a fake server on your computer. The only exceptions are www.googletagmanager.com, so the real container can load, and the local copy of the shop. So even an address GA4 might switch to can't reach the internet. (GA4 really does this: when its usual address fails, it tries `www.google.com/g/collect` instead.)
2. **The fake server answers everything.** It reads and keeps every request, answers GA4 requests with "204 No Content" like the real GA4, and marks every answer with a header (`x-fake-ga4: 1`). It speaks HTTPS using a self-signed certificate made fresh for each run in a temporary folder and deleted afterwards. Certificates, keys and network logs are listed in `.gitignore`. Only these tests tell Chrome to accept that certificate; the dataLayer tests don't.
3. **Every test checks Chrome's own network log.** Chrome records every request it makes, including the ones sent as a page closes. After each GA4 request test, the log is read: any request to an address other than the shop and GTM that got an answer without the fake server's mark counts as a leak, and the test fails. Requests to GTM are allowed only for the container (`gtm.js`), Google's tag library (`gtag/js`), and GTM's own diagnostics (`/a` and `/td`). The diagnostics must not hold GA4 event names, event fields, products, a measurement ID, an order or product ID, or an email address.
4. **NET proves it from the other side.** It points every blocked address at a port where nothing is listening and runs a whole shopping trip. Every GA4 request must fail with no answer, the page-close requests included.

## GA4's 5-second delay and requests sent as a page closes

When something happens on a page (such as a click on Add to cart), GA4 doesn't send it straight away. It holds the event for about 5 seconds, in case more events come along that it can send together. Events sent while a page is loading (such as view_item or purchase) go out almost at once.

If the shopper leaves the page before those 5 seconds are up, GA4 sends whatever it is holding as the page closes. Two events nearly always go this way, because the page changes straight after them: select_item (clicking a product opens the product page) and add_payment_info (Place order opens the thank-you page).

For the tests, this means:
- After a shopping trip, the tests leave the page so everything still waiting is sent. They wait until as many GA4 events have arrived as there were dataLayer pushes (up to 20 seconds), then wait 6 more seconds in case anything extra, such as a duplicate, is still coming.
- The requests sent as a page closes are exactly the ones Playwright's own interception can miss, which is why the fake server and the network-log check are needed.

## Deliberate breaks

To prove the tests can fail, the tracking was broken on purpose, one break at a time, and the tests were run against each one. The shop's real files and the live GTM container were never changed. All 17 breaks were caught.

**dataLayer breaks** (made in a separate copy of the shop):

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

The GA4 request tests also ran during these breaks. Some of them failed too, but only the dataLayer tests are listed above.

**GA4 request breaks** (made inside the test run with the `GA4_BREAK` setting, see the top of `ga4-requests.spec.js`):

| Break | How it was made | Tests that failed |
| --- | --- | --- |
| purchase isn't forwarded | the test browser's copy of `gtm.js` has purchase removed from the trigger | P4, C3, GA4-COUNT, P2 (GA4), GA4-MATCH, P6 (GA4) |
| the page address is removed | the fake server strips `dl` from the requests it receives | P4, C3, P6 (GA4) |
| the value is changed | the fake server adds 1.00 to every value it receives | P2 (GA4), GA4-MATCH |
| an event is sent twice | the fake server records every add_to_cart request twice | C3, GA4-COUNT, GA4-MATCH |

C3 and GA4-MATCH also fail when an event is missing or doubled, because they first check that every dataLayer push has exactly one GA4 event to compare with.

## Remaining weak spots

These are places where a test could pass even though the tracking is wrong, or things the tests don't cover.

1. **The GA4 request tests depend on Google and the live container.** See above. A change to the published container can make them fail, or, if it changed in a way these tests don't look at, still pass.
2. **GTM's own diagnostics do reach Google.** Requests to `www.googletagmanager.com/a` and `/td` go to the real Google, including the page path. The tests check their addresses for GA4 event data, but can't see the body of a `/td` POST.
3. **Three of the four GA4 breaks were simulated in the fake server.** Removing `dl`, changing the value and doubling add_to_cart were done to what the fake server received, not by changing GTM. They prove the checks work, not that GTM would fail in exactly that way.
4. **A duplicate that arrives very late would be missed.** The tests wait 6 seconds after the expected events arrive. A duplicate sent later than that wouldn't be counted.
5. **Events are matched by name and order.** GA4-MATCH and C3 compare the first add_to_cart push with the first add_to_cart GA4 event, and so on. If GA4 ever sent two events of the same name out of order, a correct setup could fail.
6. **The page address is compared without the port.** GA4 leaves the port (`:4173`) out of `dl` locally. The live site has no port, so this only affects the local tests.
7. **The fake server isn't the real GA4.** It always answers "204 No Content". It doesn't check whether GA4 would accept, process or report the events. DebugView and BigQuery are still the place to check that.
8. **The expected prices came from the shop itself.** The tracking plan doesn't list prices, so the prices in the tests were copied from the shop's current product data. The tests catch a price that changes, but not one that was wrong from the start.
9. **C6 can't see personal details inside an allowed field.** It blocks any `@` and any field the plan doesn't list, but it couldn't tell if a customer's name ended up inside an allowed field such as `item_name`. The shop collects no personal details today.
10. **C4 only covers the actions it lists.** It doesn't check the browser's Back and Forward buttons, typing into the quantity picker, or opening a product in a new tab with Cmd-click or middle-click.
11. **E7 and P6 only look within one browser.** A cart saved from an earlier visit, or a different browser, isn't tested.
12. **Only hidden Chromium is tested.** The tests don't run in Safari or Firefox, in a visible window, or on a real phone. They run on Linux through GitHub Actions on every push.
