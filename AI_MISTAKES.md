2026-12-18: The AI coach's GitHub sign-in steps listed prompts in an order the current gh version doesn't use. Caught by comparing with the screen.
2026-12-18: Claude Code left two checkout error messages without test labels. Its own test run caught it, and it added them.
2026-12-19: Claude Code's test script included a check that always passed, so it proved nothing. It spotted this and removed it before running the tests.
