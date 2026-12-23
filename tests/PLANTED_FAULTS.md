# Planted faults

To prove the Playwright tests catch real tracking mistakes, four faults were planted in the shop's own code, one per pull request. Each pull request has two commits: the first adds the fault, the second removes it. GitHub Actions ran all 32 tests after each commit. All four pull requests were closed without merging, so none of the faults ever reached `main` or the live shop. The branches are kept so the runs can be looked at again.

**All four faults were caught.** With each fault in place, at least one test failed. After each fault was removed, all 32 tests passed.

Each commit ran the tests twice (once for the push and once for the pull request), and both runs gave the same result every time. The links below go to the push runs.

| Fault | Tests that failed with the fault | After removal |
| --- | --- | --- |
| 1. Duplicated transactions | P6, P6 (GA4) | 32 of 32 passed |
| 2. Missing transactions | P2, P5, P2 (GA4), GA4-COUNT, C1, C2, C5, C6, EXTRA | 32 of 32 passed |
| 3. Page location not captured | P4 | 32 of 32 passed |
| 4. Revenue mismatch | P2, P5, P2 (GA4) | 32 of 32 passed |

## 1. Duplicated transactions

**What went wrong:** The shop remembers which orders it has already sent to GA4, so a refreshed thank-you page doesn't send the purchase again. The fault removed that check. Every time the thank-you page loaded, the same order was sent as a new purchase.

**What it would cost a business:** Any customer who refreshed, bookmarked or reopened the thank-you page would send the same order again. GA4's own reports may hide the problem, because GA4 removes repeat purchases with the same transaction ID from the same user on web streams ([Google's help page](https://support.google.com/analytics/answer/12313109)). But the raw BigQuery export could still hold every copy, and other tools that read the purchase event may count it again. Revenue, order counts and conversion rates built from that data would be too high, so budget could go to campaigns that seem to work better than they do.

**Tests that caught it (2):**
- P6: refreshing or reopening the thank-you page sends no second purchase. The dataLayer held 3 purchases for one order instead of 1.
- P6 (GA4): refreshing the thank-you page sends no second purchase request. GA4 received 2 purchase requests for one order instead of 1.

**Links:** [pull request #1](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/pull/1) · [failing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50593265021) · [passing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50593461384)

## 2. Missing transactions

**What went wrong:** Orders with Express shipping never sent a purchase. Standard orders were tracked as normal, so the fault only showed up for some customers.

**What it would cost a business:** Every Express order would be missing from GA4's revenue and order counts. Express buyers are often the ones who spend more or need things quickly, so reports would understate revenue and give a false picture of who buys. Campaigns that bring in Express customers would look like they don't convert and could be switched off.

**Tests that caught it (9):**
- P2: purchase value and shipping match the shop's order list to the cent. No purchase was found for the Express order.
- P5: every order in the shop's order list has a matching purchase event. The order list had 2 orders, but only 1 purchase was sent.
- P2 (GA4): the purchase request matches the order list. GA4 received no purchase request.
- GA4-COUNT: each of the 10 events reaches GA4 exactly once. No purchase was pushed on the journey.
- C1, C2, C5, C6 and EXTRA. These test journeys use Express shipping, and each test first checks that all 10 plan events happened. They failed at that check, because purchase was missing.

**Links:** [pull request #2](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/pull/2) · [failing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50593649905) · [passing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50593828756)

## 3. Page location not captured

**What went wrong:** The thank-you page tried to give GA4 a tidier page address for the purchase, built from a field that orders don't have. GA4 received a broken page address (`http://127.0.0.1:4175undefined` when checked locally) instead of the thank-you page. The dataLayer was still correct, so only the GA4 request showed the problem.

**What it would cost a business:** GA4 couldn't tie purchases to the page they happened on. Reports by page, funnel reports and anything that filters on the thank-you page would lose every purchase, even though revenue still showed up elsewhere. Teams would see sales in one report and none in another, and could spend a long time working out why.

**Tests that caught it (1):**
- P4: the purchase request includes the page address (dl), and it is the thank-you page. The page address GA4 received wasn't a valid web address.

**Links:** [pull request #3](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/pull/3) · [failing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50594132386) · [passing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50594317329)

## 4. Revenue mismatch

**What went wrong:** The purchase value included the shipping charge. The tracking plan says value is the product total only, with shipping sent separately.

**What it would cost a business:** GA4 revenue would be higher than the shop's real product sales by the shipping charged on every order, and would never match the shop's own records or the finance team's numbers. Return on ad spend would look better than it is, and once people notice the numbers don't match, they stop trusting the reports at all.

**Tests that caught it (3):**
- P2: purchase value and shipping match the shop's order list to the cent. The value was 87.45 instead of 74.50.
- P5: every order in the shop's order list has a matching purchase event. The value was 46.85 instead of 33.90.
- P2 (GA4): the purchase request matches the order list. GA4 received 87.45 instead of 74.50.

**Links:** [pull request #4](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/pull/4) · [failing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50594522337) · [passing run](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/runs/50627359935)
