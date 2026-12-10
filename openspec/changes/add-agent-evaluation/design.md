## Context

The historical 12/12 result is evidence of product-suite execution, not agent performance. Reference subject: Planning Poker, commit `cb76c1b0ec8862068f54c9b1ebc125c391115150`; verify checkout and authoritative requirements before running. The audit baseline is tracked in #15/#16.

## Goals / Non-Goals

- Explicit task and repetition schedule, external grader identity and evidence digests, strict input validation, no favorable treatment of missing runs.
- Pair variants with the same suite, subject, model version and environment. Record configuration differences as the treatment.
- No automated LLM grader or provider integration in this increment. No invented seeded-defect evidence, costs, or task outcomes.

## Decisions

Use a dependency-free Node module in benchmarks/agent-eval. The evaluation contract accepts only independently prepared grading observations. The scorer verifies structure, schedule and completeness, not the authenticity or correctness of human judgment. A pass requires evidence digest and reviewer identifier; a failed or missing check cannot be silently omitted. Safety failure is a separate hard gate. Freeze suite JSON bytes and model/environment identity before execution. For a meaningful paired comparison, require identical suite digest, subject SHA, model, environment and scheduled task/repetition keys. The treatment is a different harness commit and/or configuration digest; require separate variant identities. Each observation carries a unique execution identifier and trace digest, retained in the report. Reject reuse of an execution identifier across variants. Do not claim non-inferiority or statistical significance from the initial deterministic comparison; report paired counts and leave experimental inference to a predeclared analysis plan.

## Risks / Trade-offs

- Self-grading or forged evidence can mislead even a strict schema. Keep oracle and grading separate from the agent, retain raw evidence, and require reviewer verification outside this scorer.
- Public task catalog can leak expected checks. Provide task-only input to the agent; isolate rubric and grading artifacts.
- Small samples are descriptive, not statistical proof.
- Model aliases can drift; record immutable provider version if available or mark comparison limitations.

## Migration Plan

Add contract and tests without altering existing skills. Run deterministic unit tests and repository validation. Capture real matched model runs only when the provider and isolated subject are available.
