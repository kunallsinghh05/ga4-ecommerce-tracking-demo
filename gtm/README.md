# GTM container export

`GTM-W57FRSBS-v3.json` is an unedited export of the Google Tag Manager container GTM-W57FRSBS, version 3 (named "v2 - Ecommerce events" in GTM), exported on 20 December 2026. I built this container by hand in the GTM interface. The notes below describe only what is in the file.

## Tags

- **GA4 - Base tag** (Google Analytics tag, type `dest_ga`): loads GA4 for the measurement ID G-MWX6C6VXP6. It fires once per event on GTM's built-in trigger "Initialization - All Pages" (trigger ID 2147479573). Built-in triggers aren't listed in the export, so the name was confirmed in the GTM interface.
- **GA4 - Ecommerce events** (GA4 event tag, type `gaawe`): sends an event to G-MWX6C6VXP6 using the dataLayer event name (`{{Event}}`) as the GA4 event name, with "send ecommerce data" turned on and the data taken from the dataLayer. It fires on the trigger below.

## Trigger

- **Event - All ecommerce** (custom event): fires when the dataLayer event name matches the regex `^(view_item_list|select_item|view_item|add_to_cart|remove_from_cart|view_cart|begin_checkout|add_shipping_info|add_payment_info|purchase)$`, the 10 events in `shop/TRACKING_PLAN.md`, and nothing else.

## Settings

- **Automatic events** (`ogt_auto_events`): outbound clicks, scroll, file downloads, history changes and video are on. Form interactions are off.
- **First-party data** (`ogt_1p_data_v2`): turned off.

The container has no user-defined variables. It uses five built-in ones: Page URL, Page Hostname, Page Path, Referrer and Event.

## Naming pattern

Names follow the pattern **[platform or type] - [what it covers]**. For example:

- Tag: "GA4 - Ecommerce events"
- Trigger: "Event - All ecommerce"
- A future data layer variable: "DLV - payment_type"

The existing names already fit this pattern. The pattern was written down on 23 December 2026, after the container was built.

## What I kept simple

- One GA4 event tag for all 10 ecommerce events, instead of ten tags.
- One trigger for all 10 events, instead of ten triggers.
- No custom (user-defined) variables.
- Automatic form tracking turned off.
