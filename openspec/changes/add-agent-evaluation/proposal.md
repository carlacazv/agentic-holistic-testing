## Why

The existing Planning Poker benchmark measures a prewritten suite, not agent decisions. Issue #17 needs a reproducible, independently graded agent evaluation before optimizing the harness.

## What Changes

- Define an offline, provider-neutral evaluation contract with pinned suite, subject, harness, model, configuration and run schedule.
- Add deterministic grading and paired comparisons that fail closed on missing evidence or safety failures.
- Start with a Planning Poker task catalog and a local synthetic grading fixture; do not claim executed agent results.
- Keep real provider execution and measured telemetry explicit follow-ups. No paid model calls or automatic merge.

## Capabilities

### New Capabilities

- `agent-evaluation`: independently graded, reproducible agent outcomes and matched comparison.

### Modified Capabilities

None.

## Impact

Add isolated benchmark code and tests, documentation and OpenSpec artifacts. Preserve existing QA runtime, schemas and product benchmark.
