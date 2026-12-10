# Harness evolution: initial static audit

Date: 2026-12-10  
Baseline: [32fcf4b](https://github.com/carlacazv/agentic-holistic-testing/commit/32fcf4b552b52b2a1a9cc4f5266cb0b02e1b9b21)  
Tracking: [#15](../../issues/15), [#16](../../issues/16)  
Source: [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) (Lance Martin, 2026-12-08).

## Status and scope

Static review of the nine skill instruction files, manifest, README, AGENTS.md, CLI, cycle implementation, adapter builder, RunStore, and project evidence ledger. Findings are hypotheses unless directly supported by source behavior. The official Claude audit commands, agent executions, and repository tests have not been run for this audit. No performance gain is claimed. This is a first-pass inventory, not an exhaustive line-by-line audit of every runtime validator.

## Constraint classes

- **Invariant**: authorization, security, evidence integrity, truthful status. Never relax merely for speed.
- **Outcome contract**: objective quality or behavioral requirement; enforce with deterministic checks where practical.
- **Default**: useful convention; allow equivalent alternatives when the contract permits.
- **Potential redundancy**: extra reasoning, repeated lookup or review without demonstrated added value.
- **Experiment candidate**: a proposed change requiring matched evaluation.

## Anti-pattern inventory

| Article pattern | Evidence and assessment | Decision / experiment |
| --- | --- | --- |
| Verification rituals | AGENTS.md calls for narrow risk-based checks; RunStore.finalize validates indexed files and completion contracts. implement-playwright validates before execution and after importing real evidence; these serve distinct purposes. | Preserve integrity and final verification. Measure repeated calls with no new inputs; do not remove three zero-retry repetitions without evidence. |
| Redundant review | skills/manifest.json requires review-plan before automation-strategy; review-plan permits declining modifications with no durable output. | #20: allow a checksum-valid plan directly under explicit risk policy; test decline and high-risk branches. |
| Reasoning scaffolds | No forced disclosure of private reasoning in the inspected skill instructions. | Preserve evidence-based rationales, not prescribed hidden reasoning. |
| Fixed process | src/workflows/cycle.mjs defaults selectedSkills to all CYCLE_SKILLS; src/cli.mjs cycle-start only exposes a single --skill, despite cycle instructions calling for minimal selection. implement-playwright prescribes many architectural details. | #19: expose and validate selected subset with real dependency evidence; #21: evaluate contextual defaults. |
| Narrow tools | CLI has specialized validation, permission and state commands; the provider can use general tools. No evidence that specialization currently impairs completion. | Keep boundary tools; measure duplicate calls before consolidation. |
| Mis-calibrated subagents | Independent skills and optional cycle; no required specialist delegation found. | Preserve optional delegation; compare only if justified by tasks. |
| Undersized token budgets | No token ceiling identified in inspected runtime contracts; provider limits are not verified. | #18: record actual limits and missing telemetry; do not infer provider constraints. |
| No sense of time | explore specifies a timebox; cycle and envelope excerpts do not demonstrate agent-wide elapsed or remaining time. | #18: test visible resource signals and accurate stop/resume behavior. |
| Boosters | Imperatives in instructions mostly define safety and outcome conditions; some may be redundant effort signals. | #21: classify and simplify only after baseline; keep enforceable requirements. |

## Skill-level initial inventory

| Skill | Preserve | Candidate to investigate |
| --- | --- | --- |
| plan | authoritative oracle, traceability, explicit dispositions, risk coverage | technique selection and heuristic checklist proportional to risk; retain strict boundary analysis when relevant |
| review-plan | checksum integrity, user choice, real modification evidence | risk-based invocation and no-write outcome |
| automation-strategy | equivalent confidence, approval, complete assessment | reduce repetitive rationale where evidence is already linked |
| implement-playwright | architecture contract, fixture isolation, cleanup, AST validation, real report import | prompt duplication and repository-native equivalent conventions |
| explore | charter/permissions, reproducibility, oracle reconciliation, deduplication before external publish | narrow tracker lookups to meaningful findings; compare missed duplicates |
| accessibility | manual and automated evidence, explicit unresolved criteria | contextual scope and avoid redundant checks |
| performance | comparable measurements, explicit budgets or uncertainty | assess repetition requirements by measurement variability, not arbitrary savings |
| report | integrity, separate workflow/verification/release statuses, explicit gaps | concise evidence-linked synthesis |
| cycle | resumability, explicit scope, verified run IDs | adaptive selection and dependency resolution |

Source paths: `skills/holistic-qa/<skill>/instructions.md`, `skills/manifest.json`, `src/workflows/cycle.mjs`, `src/cli.mjs`, `src/core/run-store.mjs`, `scripts/build-adapter.mjs`, `AGENTS.md`, `site/project-data.mjs`.

## Baseline and next experiments

The evidence ledger reports 12/12 Planning Poker browser executions (four prewritten cases, three repetitions, zero retries). It explicitly does not evaluate agent discovery or generation. Treat this as historical product-suite evidence only.

#17 establishes a pinned agent baseline and independent ground truth. #18 adds measured resource telemetry. #19, #20 and #21 isolate behavioral and prompt changes; #22 compares and publishes results. Keep model/version, subject commit, inputs, environment, budget, and grading rubric fixed within each comparison; use repeated runs. Measure task success, missed defects, false positives, traceability, safety, cost and elapsed time. Do not claim improvement from a single run.

Proposed decision rule: reject any safety or integrity violation; reject material quality regression under a predeclared rubric; accept efficiency gains only when evidence supports non-inferior quality. If inconclusive, retain baseline or gather more evidence within approved budgets. Set quantitative thresholds and sample size before running the eval.

## Iteration record template

- Issue / experiment ID:
- Exact baseline and candidate commits:
- Hypothesis and observed failure:
- Constraint classes and expected invariants:
- OpenSpec change (when behavioral):
- Test/eval commands, versions, inputs, budget:
- Raw evidence links and results (including failure and unavailable telemetry):
- Quality / cost / time comparison:
- Decision (retain, revise, revert, blocked) and rationale:
- PR, reviewer, next action:

## Known limitations

No Claude Code CLI audit, agent-level baseline or tests were executed in this session. The project has no measured before/after efficiency result yet. The native GitHub Projects board is not created; #15 and its linked issues act as the tracking hub. This document is deliberately documentation-only; behavior changes require focused specifications and validation.
