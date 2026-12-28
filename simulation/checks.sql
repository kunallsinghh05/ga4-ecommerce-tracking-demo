-- BigQuery checks for the shopper simulation of 25 December 2026. See PLAN.md.
-- Table: shop-analytics-518106.analytics_570876101.events_20261225
-- Only visitors (user_pseudo_id) with a page_location containing utm_campaign=sim_20261225 are counted.
-- This is simulated data: it tests the measurement, not real shopper behaviour.
-- STRPOS is used rather than LIKE, because "_" in LIKE matches any character.

-- 1. Which products are viewed but not bought: views against purchases by product.
--    Expected: NN-011 viewed by 7 visitors and purchased 0 times.
WITH sim_visitors AS (
  SELECT DISTINCT user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225`, UNNEST(event_params) AS param
  WHERE param.key = 'page_location'
    AND STRPOS(param.value.string_value, 'utm_campaign=sim_20261225') > 0
)
SELECT
  item.item_id,
  ANY_VALUE(item.item_name) AS item_name,
  COUNT(DISTINCT IF(e.event_name = 'view_item', e.user_pseudo_id, NULL)) AS visitors_viewing,
  COUNTIF(e.event_name = 'view_item') AS view_item_rows,
  COUNT(DISTINCT IF(e.event_name = 'purchase', e.ecommerce.transaction_id, NULL)) AS orders_containing,
  SUM(IF(e.event_name = 'purchase', item.quantity, 0)) AS purchase_item_quantity_rows
FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
JOIN sim_visitors USING (user_pseudo_id), UNNEST(e.items) AS item
WHERE e.event_name IN ('view_item', 'purchase')
GROUP BY item.item_id
ORDER BY item.item_id;

-- 2. Where people give up between the cart and payment: distinct visitors at each funnel step.
--    Expected: view_cart 21, begin_checkout 18, add_shipping_info 16, add_payment_info 14, purchase 14.
WITH sim_visitors AS (
  SELECT DISTINCT user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225`, UNNEST(event_params) AS param
  WHERE param.key = 'page_location'
    AND STRPOS(param.value.string_value, 'utm_campaign=sim_20261225') > 0
)
SELECT
  COUNT(DISTINCT e.user_pseudo_id) AS sim_visitors,
  COUNT(DISTINCT IF(e.event_name = 'view_cart', e.user_pseudo_id, NULL)) AS view_cart,
  COUNT(DISTINCT IF(e.event_name = 'begin_checkout', e.user_pseudo_id, NULL)) AS begin_checkout,
  COUNT(DISTINCT IF(e.event_name = 'add_shipping_info', e.user_pseudo_id, NULL)) AS add_shipping_info,
  COUNT(DISTINCT IF(e.event_name = 'add_payment_info', e.user_pseudo_id, NULL)) AS add_payment_info,
  COUNT(DISTINCT IF(e.event_name = 'purchase', e.user_pseudo_id, NULL)) AS purchase
FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
JOIN sim_visitors USING (user_pseudo_id);

-- 3. Which shipping option people choose: add_shipping_info by shipping_tier.
--    Expected: Standard 10 visitors, Express 6 visitors.
WITH sim_visitors AS (
  SELECT DISTINCT user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225`, UNNEST(event_params) AS param
  WHERE param.key = 'page_location'
    AND STRPOS(param.value.string_value, 'utm_campaign=sim_20261225') > 0
)
SELECT
  (SELECT value.string_value FROM UNNEST(e.event_params) WHERE key = 'shipping_tier') AS shipping_tier,
  COUNT(DISTINCT e.user_pseudo_id) AS visitors,
  COUNT(*) AS event_rows
FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
JOIN sim_visitors USING (user_pseudo_id)
WHERE e.event_name = 'add_shipping_info'
GROUP BY shipping_tier
ORDER BY visitors DESC;

-- 4. Does revenue match the order list: each order with transaction_id, times sent, revenue and shipping.
--    Expected: 14 orders matching orders.csv. times_sent counts export rows; unique_sends counts
--    rows with the same user and batch IDs once (see bigquery/RESULTS.md on duplicate export rows).
WITH sim_visitors AS (
  SELECT DISTINCT user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225`, UNNEST(event_params) AS param
  WHERE param.key = 'page_location'
    AND STRPOS(param.value.string_value, 'utm_campaign=sim_20261225') > 0
)
SELECT
  e.ecommerce.transaction_id,
  COUNT(*) AS times_sent,
  COUNT(DISTINCT CONCAT(e.user_pseudo_id, '-', CAST(e.batch_page_id AS STRING), '-',
    CAST(e.batch_ordering_id AS STRING), '-', CAST(e.batch_event_index AS STRING))) AS unique_sends,
  MIN(e.ecommerce.purchase_revenue) AS purchase_revenue_min,
  MAX(e.ecommerce.purchase_revenue) AS purchase_revenue_max,
  MIN(e.ecommerce.shipping_value) AS shipping_value_min,
  MAX(e.ecommerce.shipping_value) AS shipping_value_max
FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
JOIN sim_visitors USING (user_pseudo_id)
WHERE e.event_name = 'purchase'
GROUP BY e.ecommerce.transaction_id
ORDER BY e.ecommerce.transaction_id;

-- 5. Why Standard has 11 add_shipping_info rows for 10 visitors: every visitor with more than one row.
--    Added on 29 December 2026, after the results, to investigate the extra row. See RESULTS.md.
--    Unlike queries 1 to 4, this looks at every visitor in the table, not only the simulation's.
SELECT
  user_pseudo_id,
  FORMAT_TIMESTAMP('%H:%M:%E6S', TIMESTAMP_MICROS(event_timestamp), 'Australia/Melbourne') AS melbourne_time,
  (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'shipping_tier') AS shipping_tier,
  batch_page_id,
  batch_ordering_id,
  batch_event_index
FROM `shop-analytics-518106.analytics_570876101.events_20261225`
WHERE event_name = 'add_shipping_info'
QUALIFY COUNT(*) OVER (PARTITION BY user_pseudo_id) > 1
ORDER BY user_pseudo_id, event_timestamp;

-- 6. Which payment type buyers used: simulation visitors who placed an order, by payment_type in add_payment_info.
--    Added on 29 December 2026, after the first results, because queries 1 to 4 did not check payment type.
--    Expected: Demo wallet 8 buyers, Demo invoice 6 buyers.
WITH sim_visitors AS (
  SELECT DISTINCT user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225`, UNNEST(event_params) AS param
  WHERE param.key = 'page_location'
    AND STRPOS(param.value.string_value, 'utm_campaign=sim_20261225') > 0
),
buyers AS (
  SELECT DISTINCT e.user_pseudo_id
  FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
  JOIN sim_visitors USING (user_pseudo_id)
  WHERE e.event_name = 'purchase'
)
SELECT
  (SELECT value.string_value FROM UNNEST(e.event_params) WHERE key = 'payment_type') AS payment_type,
  COUNT(DISTINCT e.user_pseudo_id) AS buyers,
  COUNT(*) AS event_rows
FROM `shop-analytics-518106.analytics_570876101.events_20261225` AS e
JOIN buyers USING (user_pseudo_id)
WHERE e.event_name = 'add_payment_info'
GROUP BY payment_type
ORDER BY buyers DESC;
