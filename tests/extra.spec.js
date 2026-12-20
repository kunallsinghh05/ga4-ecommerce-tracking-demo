// extra.spec.js
// A check that isn't one of the 24 plan rules, but protects them:
// before each of our 10 events the shop must push { ecommerce: null },
// so values from an earlier event (such as an old items list) can never carry over.

const { test, expect, allPushes, fullJourney, PLAN_EVENTS } = require('./helpers');

test('EXTRA: every ecommerce event is cleared first', async ({ page }) => {
  await fullJourney(page);   // causes all 10 events, or fails
  const pushes = await allPushes(page);   // the whole dataLayer, GTM's own entries included

  const ourEvents = pushes.map((push, index) => ({ push, index })).filter(({ push }) => push && PLAN_EVENTS.includes(push.event));
  expect(ourEvents.length).toBeGreaterThanOrEqual(PLAN_EVENTS.length);

  for (const { push, index } of ourEvents) {
    // The entry directly before must be exactly { ecommerce: null }, with nothing in between.
    expect(pushes[index - 1], `entry before ${push.event} (dataLayer position ${index})`).toEqual({ ecommerce: null });
  }
});
