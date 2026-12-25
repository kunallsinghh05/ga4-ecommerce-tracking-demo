# Shopper simulation

A script ran 28 planned visits through the live demo shop on 25 December 2026. Each visit ran in its own fresh, visible Chromium window, with `utm_campaign=sim_20261225`. The aim is to check that the measurement (dataLayer → GTM → GA4 → BigQuery) counts what really happened. We know exactly what happened, because the visits were planned in advance.

**This is scripted data, not real shopper behaviour.** The products, choices and drop-off points were chosen by me. Nothing here says how real people shop.

`npm test` and GitHub Actions never run anything in this folder.

## Files

| File | What it is for |
| --- | --- |
| [PLAN.md](PLAN.md) | Every visit and the expected totals, written before any visit ran |
| [run.js](run.js) | Runs the visits: `node simulation/run.js --trial` or `--main` |
| [visits.csv](visits.csv) | One row for each of the 28 visits: group, number, outcome, order number and Melbourne start and end times |
| [orders.csv](orders.csv) | The 14 orders, copied from the shop's order list before each browser closed |
| [compare.js](compare.js) | Compares visits.csv and orders.csv with PLAN.md: `node simulation/compare.js` (result: no differences) |
| [checks.sql](checks.sql) | BigQuery queries for the four client questions, limited to the simulation's visitors |
| [trial/](trial/) | The two trial visits (`utm_campaign=sim_trial`) that checked the script before the main run |

## Results

BigQuery results: pending. The expected totals in PLAN.md were committed before the results were available.
