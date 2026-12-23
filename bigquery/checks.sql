-- BigQuery checks for the GA4 export of 21 December 2026.
-- Table: shop-analytics-518106.analytics_570876101.events_20261221
-- Results are in RESULTS.md.

-- a. Each purchase by order number: how many times it was sent, with its revenue, shipping and item count.
SELECT
  ecommerce.transaction_id,
  COUNT(*) AS times_sent,
  SUM(ecommerce.purchase_revenue) AS purchase_revenue,
  SUM(ecommerce.shipping_value) AS shipping_value,
  SUM(ecommerce.total_item_quantity) AS total_item_quantity
FROM `shop-analytics-518106.analytics_570876101.events_20261221`
WHERE event_name = 'purchase'
GROUP BY ecommerce.transaction_id
ORDER BY ecommerce.transaction_id;

-- b. How many times each of the 10 ecommerce events in the tracking plan was recorded.
SELECT
  event_name,
  COUNT(*) AS events
FROM `shop-analytics-518106.analytics_570876101.events_20261221`
WHERE event_name IN (
  'view_item_list', 'select_item', 'view_item', 'add_to_cart', 'remove_from_cart',
  'view_cart', 'begin_checkout', 'add_shipping_info', 'add_payment_info', 'purchase'
)
GROUP BY event_name
ORDER BY events DESC, event_name;

-- c. Shipping and payment choices: add_shipping_info by shipping_tier and add_payment_info by payment_type.
SELECT
  event_name,
  (SELECT value.string_value FROM UNNEST(event_params)
   WHERE key IN ('shipping_tier', 'payment_type')) AS choice,
  COUNT(*) AS events
FROM `shop-analytics-518106.analytics_570876101.events_20261221`
WHERE event_name IN ('add_shipping_info', 'add_payment_info')
GROUP BY event_name, choice
ORDER BY event_name, events DESC;

-- d. Privacy check: how many event_params string values contain '@' (a sign of an email address).
SELECT
  COUNT(*) AS values_with_at_sign
FROM `shop-analytics-518106.analytics_570876101.events_20261221`,
  UNNEST(event_params) AS param
WHERE param.value.string_value LIKE '%@%';

-- e. Every add_payment_info in Melbourne time, with its payment type, value and batch IDs.
SELECT
  FORMAT_TIMESTAMP('%Y-%m-%d %H:%M:%E3S', TIMESTAMP_MICROS(event_timestamp), 'Australia/Melbourne') AS melbourne_time,
  (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'payment_type') AS payment_type,
  (SELECT COALESCE(value.double_value, value.float_value, CAST(value.int_value AS FLOAT64))
   FROM UNNEST(event_params) WHERE key = 'value') AS value,
  batch_page_id,
  batch_ordering_id,
  batch_event_index
FROM `shop-analytics-518106.analytics_570876101.events_20261221`
WHERE event_name = 'add_payment_info'
ORDER BY event_timestamp;

-- f. Unique add_payment_info events: rows with the same user and batch IDs count once.
SELECT
  COUNT(DISTINCT CONCAT(
    user_pseudo_id, '-',
    CAST(batch_page_id AS STRING), '-',
    CAST(batch_ordering_id AS STRING), '-',
    CAST(batch_event_index AS STRING)
  )) AS unique_add_payment_info
FROM `shop-analytics-518106.analytics_570876101.events_20261221`
WHERE event_name = 'add_payment_info';
