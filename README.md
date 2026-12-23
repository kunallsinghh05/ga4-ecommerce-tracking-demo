# ga4-ecommerce-tracking-demo

[![Tests](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/workflows/tests.yml/badge.svg)](https://github.com/kunallsinghh05/ga4-ecommerce-tracking-demo/actions/workflows/tests.yml)

The badge shows whether all the Playwright tests passed on GitHub Actions the last time they ran on the main branch.

A practice project for learning GA4 ecommerce tracking, with a GA4 property exporting daily to a BigQuery sandbox. The placeholder shop lives in `shop/` and is published with GitHub Pages; progress is logged in `PROGRESS.md`.

Four tracking faults were planted in separate pull requests to prove the tests catch them. See [tests/PLANTED_FAULTS.md](tests/PLANTED_FAULTS.md).

BigQuery checks of the GA4 export and their results are in [bigquery/RESULTS.md](bigquery/RESULTS.md). The reasons behind the main choices, including dead ends, are in [DECISIONS.md](DECISIONS.md).
