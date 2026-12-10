# Offline telemetry foundation

Issue #18. Import independently captured measurements keyed by execution ID:

```json
{"schema_version":1,"metrics":{"elapsed_ms":{"value":1250,"source":"runtime","source_sha256":"<64 lowercase hex characters>"}}}
```

Supported metrics: elapsed_ms, input_tokens, output_tokens, tool_calls, validation_attempts, cost_usd_micros (one million units per USD). Missing values are null. Every numeric value must have source provenance. The example is illustrative, not observed agent performance.

`normalizeTelemetry` validates shape and removes unrelated fields; `resourceStatus` reports available/unknown/exhausted/unconfigured signals; `summarizeTelemetry` takes the score report and a telemetry map keyed by execution ID. Each aggregate input must also include the matching `execution_id` and `trace_sha256` from the score report. Missing attempts prevent complete totals. The sum of elapsed milliseconds is total measured execution effort, not wall-clock duration of parallel runs. Failed attempts still count towards cost. No ratio is produced with incomplete grading or zero successes. Source authenticity and pricing methodology must be checked by the operator. This module does not make live provider calls, enforce a live budget, or modify RunStore. Run `node --test test/agent-telemetry.test.mjs` for synthetic regression checks.
