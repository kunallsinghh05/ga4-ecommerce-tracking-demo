# Decisions

Entries dated before 23 December 2026 were written up on that day from my progress log, mistakes log and commits. Later entries are written as I go.

Dead ends are marked **Dead end**.

## 18 December 2026: Product value kept separate from shipping

**Problem:** The purchase event needs a value, and an order's total includes both products and shipping.

**Options:** Put shipping inside value, or keep value for products only and send shipping in its own field.

**What I chose:** value covers products only. Shipping goes in the purchase event's own shipping field.

**Why:** Google recommends it. Keeping them apart also lets rule P2 in the tracking plan check value and shipping against the shop's order list separately, each to the cent.

## 19 December 2026: Each order number sent only once

**Problem:** If a shopper refreshes, bookmarks or reopens the thank-you page, the purchase could be sent again and the same order would count twice in GA4.

**Options:** Send the purchase every time the thank-you page loads, or remember which order numbers have already been sent.

**What I chose:** The shop remembers sent order numbers in the browser's localStorage and skips any order it has already sent.

**Why:** A refresh can't duplicate a purchase, so revenue and order counts stay right. This is rule P6 in the tracking plan. On 21 December I planted a fault that removed the check, and the tests caught it (see [tests/PLANTED_FAULTS.md](tests/PLANTED_FAULTS.md)).

## 19 December 2026: Hidden browsers don't appear in GA4

**Problem:** I needed to know whether GA4 counts visits from automated browsers before I planned the test orders.

**What I tried:** A bot check with one visible browser visit and one hidden one. GA4 Realtime showed the visible visit but not the hidden one. On 20 December, the BigQuery export for 19 December kept both visible robot visits and neither hidden one.

**What I chose:** Test orders run in a visible browser window.

**Why:** Hidden visits don't show up in GA4, so test orders run that way would never reach the reports I was checking.

## 19 December 2026: Dead end: following instructions for an older GTM tag type

**Problem:** I needed a GTM tag to load GA4 on every page.

**What I tried (dead end):** The AI coach's instructions named an older GTM tag type. GTM no longer offers it.

**What I chose:** The "Google Analytics" tag type that GTM offers now. This is "GA4 - Base tag" (type `dest_ga`) in the container export.

**Why:** It is the type the real GTM screen offers. I caught the problem by checking the real screens instead of following the instructions as written.

## 20 December 2026: One GA4 event tag and one regex trigger for 10 events

**Problem:** GTM has to send 10 ecommerce events to GA4.

**Options:** A separate tag and trigger for each event (10 tags and 10 triggers), or one GA4 event tag and one trigger for all of them.

**What I chose:** One tag, "GA4 - Ecommerce events", that uses the dataLayer event name as the GA4 event name. One trigger, "Event - All ecommerce", that fires when the event name matches a regex listing the 10 events in the tracking plan and nothing else.

**Why:** There is less to build and keep in step. The tag settings live in one place, and the list of events lives in one regex that can be checked against the tracking plan.

## 20 December 2026: Dead end: relying on Playwright alone to block GA4 requests

**Problem:** The automated tests must not send test data to the real GA4 property.

**What I tried (dead end):** The AI coach's plan relied on Playwright alone to stop the requests. Requests sent as a page closes slipped past it. Up to about 20 hidden-browser test events may have reached GA4. Claude Code found this in Chrome's network log.

**What I chose:** A local fake GA4 server. Every address except GTM and the local shop goes to the fake server, and each test checks Chrome's network log for leaks.

**Why:** Requests sent as a page closes can't reach GA4 if they are sent to the fake server, and the network log check would show any that got out.

On 21 December I checked the 20 December BigQuery table and found 0 events from the local test address.

## 21 December 2026: Dead end: DebugView empty and Tag Assistant said I had no access

**Problem:** I placed test orders in Preview, but DebugView stayed empty.

**What I tried (dead end):** I first treated it as a delay. Then I checked Tag Assistant. Its Hits Sent tab showed events going to GA4, but it also showed the container name as Unknown and said I had no access to the container.

**What I chose:** I closed that session and started Preview again from inside GTM. My next order appeared in DebugView.

**Why:** Events were being sent, so the problem was the debug session, not the tracking. The likely cause is that the first session wasn't linked to my GTM access, but I didn't prove that. BigQuery later showed that the three orders placed before the restart had all been recorded.

## 23 December 2026: The double add_payment_info

**Problem:** The BigQuery export for 21 December has 7 add_payment_info rows for 6 checkouts.

**What I tried:** I listed every add_payment_info with its time and batch IDs. T3JQXF's was recorded twice, 30 ms apart, with identical batch IDs (page 1797840713313, ordering 5, event index 1). This is most likely one request recorded twice, not a shop bug, but it isn't proven.

**What I chose:** Reports count unique events: a row counts once for each combination of user_pseudo_id, batch_page_id, batch_ordering_id and batch_event_index. This gives 6.

**Why:** Counting unique events gives one add_payment_info per checkout. Purchases and revenue are not affected. Details are in [bigquery/RESULTS.md](bigquery/RESULTS.md).

## 25 December 2026: Planned visits with the expected totals set in advance

**Problem:** I wanted to know whether the measuring counts what really happened. I can only check that if I already know the correct answer.

**Options:** Look at whatever visits the shop happens to get, or run visits that I plan myself.

**What I chose:** A script ran 28 planned visits through the live shop. The expected totals were written before any visit ran and committed before the BigQuery results were available.

**Why:** With real visitors I would not know the right numbers, so I could not tell a correct count from a wrong one. Setting the totals first also means I could not change them to fit the results. This is scripted data, so it says nothing about how real people shop. The plan is in [simulation/PLAN.md](simulation/PLAN.md).

## 29 December 2026: The extra add_shipping_info row

**Problem:** The simulation has 11 add_shipping_info rows for Standard shipping, but only 10 visitors chose it.

**What I tried:** I ran one more query that lists every visitor with more than one add_shipping_info. One visitor's was recorded twice, about 0.18 seconds apart, with identical batch IDs (page 1798164375620, ordering 4, event index 1). The visitor's first-visit time matches visit G3-3. This is most likely one message recorded twice, like the double add_payment_info on 21 December, but it isn't proven.

**What I chose:** I kept the expected totals unchanged and wrote the extra row up as a finding.

**Why:** The expected totals count visitors, not rows, so 10 is still the right answer and BigQuery gives 10. Changing the totals after seeing the results would defeat the point of setting them first. Details are in [simulation/RESULTS.md](simulation/RESULTS.md).
