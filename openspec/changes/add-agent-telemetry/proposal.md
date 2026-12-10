## Why

Issue #18 requires evidence-based resource measurement to distinguish quality improvements from increased effort.

## What Changes

- Add offline provider-neutral telemetry normalization, incomplete-data reporting and resource-limit signals.
- Keep unmeasured values null, and require evidence provenance for all reported numeric values.
- Aggregate cost across all scheduled attempts without extrapolating missing measurements.

## Capabilities

### New Capabilities

- `agent-telemetry`: evidence-backed resource measurement contracts and reporting.

### Modified Capabilities

None.

## Impact

Adds benchmark utilities and tests on top of #25. Does not change the QA runtime or enforce live budgets. Provider capture and runtime integration are outstanding.
