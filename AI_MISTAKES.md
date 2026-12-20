2026-12-18: The AI coach's GitHub sign-in steps listed prompts in an order the current gh version doesn't use. Caught by comparing with the screen.
2026-12-18: Claude Code left two checkout error messages without test labels. Its own test run caught it, and it added them.
2026-12-19: Claude Code's test script included a check that always passed, so it proved nothing. It spotted this and removed it before running the tests.
2026-12-19: The AI coach expected gtm.js to return a 404 error before publishing, and named an older tag type. gtm.js loaded, and GTM now offers a Google Analytics tag type instead. Both were caught by checking the real screens.
2026-12-20: The AI's first tests didn't check that old ecommerce data is cleared before each event. I spotted it in the review of weak spots and had a test added.
