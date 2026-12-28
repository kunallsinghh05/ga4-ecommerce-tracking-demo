# ga4-ecommerce-tracking-demo

[![Tests](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/workflows/tests.yml/badge.svg)](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/workflows/tests.yml)

I built GA4 ecommerce tracking for The Stationery, a made-up shop that sells pens, notebooks and desk items, and then tested it. I planted four tracking faults and the tests caught all four. All 7 tracked orders in BigQuery match the shop's own order list.

- **Live shop:** <https://kunallsinghh05.github.io/ga4-ecommerce-tracking-demo/shop/>
- **How I think:** [DECISIONS.md](DECISIONS.md) is the best place to see this. It covers the main choices I made, the reasons for them and the dead ends.

## How the data flows

Shop → dataLayer → Google Tag Manager → GA4 → BigQuery (daily export)

## What I checked

| What I checked | Result | Proof |
| --- | --- | --- |
| Tracking plan | 10 events and 24 pass or fail rules, written before the tracking was built | [shop/TRACKING_PLAN.md](shop/TRACKING_PLAN.md) |
| GTM container | 2 tags and 1 trigger send all 10 events to GA4 | [gtm/README.md](gtm/README.md) |
| Automated tests | 32 Playwright tests cover all 24 rules and run on GitHub Actions on every push. 17 of 17 deliberate breaks were caught | [tests/README.md](tests/README.md) |
| Planted faults | 4 of 4 caught: duplicated transactions, missing transactions, missing page location and a revenue mismatch | [tests/PLANTED_FAULTS.md](tests/PLANTED_FAULTS.md) |
| BigQuery checks | Each of the 6 orders on 21 December was sent once, with the right revenue and shipping. No email addresses found. 7 of 7 tracked orders match the order list | [bigquery/RESULTS.md](bigquery/RESULTS.md), [bigquery/checks.sql](bigquery/checks.sql) |
| AI shopper | Claude in Chrome placed an order on the live shop without getting stuck, and it appears correctly in BigQuery. It also reported six possible problems with the shop | [AI_SHOPPER.md](AI_SHOPPER.md) |
| Shopper simulation | A script ran 28 planned visits with the expected totals set in advance, and every total checked in BigQuery matched. This is scripted data: it tests the measuring, not how real people shop | [simulation/README.md](simulation/README.md), [simulation/RESULTS.md](simulation/RESULTS.md) |

## How I used AI

Claude Code wrote the shop and test code from my instructions. An AI coach guided me through the project step by step.

I built the GTM container by hand in the GTM interface.

The AI made mistakes along the way. I log them, with how each was caught, in [AI_MISTAKES.md](AI_MISTAKES.md).

## Limits

- The shop is made up, and only a small number of test orders were placed.
- The shop's order list is saved in one browser (localStorage), so it only holds orders placed in that browser.
- BigQuery sandbox tables are deleted after 60 days.
- The shop has no cookie consent banner, so GA4 loads for every visitor without asking first.

## How to run the tests

You need Node.js, `openssl` (already on macOS and on Linux, including GitHub Actions) and an internet connection. Then, from the top folder of the repo:

```
npm install
npx playwright install chromium
npm test
```

The tests run in a hidden (headless) Chromium. Playwright starts a small local web server itself, so nothing else needs to be running. No test data reaches the real GA4 property, because every GA4 request goes to a fake GA4 server on your own computer.

The GA4 request tests download the real GTM container from Google each time. If Google can't be reached, or the published container changes, they can fail even though the shop is fine. More detail is in [tests/README.md](tests/README.md).
