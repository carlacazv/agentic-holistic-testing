# Agent evaluation — offline scoring foundation

Issue #17. This is not an agent runner and no live baseline is claimed. The existing Planning Poker browser suite is a distinct benchmark.

1. Verify the exact subject commit, authoritative requirements, task-only prompts, oracle, environment and grading procedure. The provided task catalog is explicitly draft; add controlled seeded-defect tasks and freeze a reviewed suite before execution. Keep rubric away from the evaluated agent.
2. Record an exact model version, environment identifier, shared controls digest (budgets, tools, settings held fixed), distinct treatment configuration digest and harness commit. Compute the SHA-256 of the frozen suite file bytes.
3. Execute every scheduled task/repetition in isolated workspaces, retaining raw evidence. Independent reviewers supply one pass/fail per check, grader identifier and SHA-256 of the evidence. Leave unknown grades absent. The scorer checks structure only; reviewers must verify raw evidence, provenance and independence.
4. Score or compare using the CLI:

```sh
node benchmarks/agent-eval/cli.mjs score suite.json baseline.json
node benchmarks/agent-eval/cli.mjs compare suite.json baseline.json candidate.json
node --test test/agent-evaluation.test.mjs
```

Run manifest: `schema_version: 1`, `variant`, `suite_sha256`, `subject_commit`, `harness_commit`, `provider`, `model_version`, `environment_id`, `controls_sha256`, `configuration_sha256`, `observations`. Each observation contains `task_id`, one-based `repetition`, unique `execution_id`, `trace_sha256` (digest of the retained raw execution trace) and `checks`, where each grade contains `id`, `result` (pass/fail), `grader_id` and `evidence_sha256`. See the unit tests for a synthetic example.

Exit 1 means malformed input; exit 2 means incomplete or unsafe evaluation; exit 0 means structurally complete scoring or descriptive comparison, NOT approval or proof of non-inferiority. Comparison reports paired transitions, never authorizes promotion, and rejects unmatched controls. Missing evidence never counts as a pass. Reports retain suite and execution provenance; duplicate execution identifiers, including reuse across variants, are rejected. An identifier or hash alone does not prove a separate execution occurred. Real agent execution, seeded-defect calibration, review of evidence authenticity, measured telemetry, sample-size calculation and statistical inference remain outstanding.
