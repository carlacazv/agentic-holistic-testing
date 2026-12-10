## Decisions

Use nonnegative safe integers for elapsed milliseconds, token and call counts, validation attempts, and cost in USD micro-units. Null means unavailable, not zero. Each measurement identifies provider/runtime and the SHA-256 of its source. The normalizer verifies shape, not authenticity. Compare limits against available measurements; unknown is not available and exhausted takes precedence. The signal is advisory until integrated with a live runner. Bind aggregate inputs to the score report by execution identifier and trace digest; reject mismatched provenance. Sum across scheduled tasks, require complete cost and complete grading before dividing by successful tasks. Include failed attempts in the numerator. Never extrapolate missing costs. A null result must remain explicit.

## Scope and risk

This is offline import and aggregation, not live instrumentation. Actual provider payload capture, monotonic elapsed-time recording, persistent budget state and enforcement, provider/version pricing and redacted evidence integration remain follow-ups. Do not commit credentials or raw private provider payloads.
