# Stacked PR review protocol

Owner request (2026-12-10): after each implementation stage, perform code review, fix findings, run the /thermo-nuclear code review skill, and fix its findings. Repeat through the roadmap with stacked pull requests.

Each PR must link its issue and parent branch/PR, identify exact base and head commits, contain a focused diff and record actual validation evidence. Review ordinary correctness, tests and contracts first; then use the requested skill if available. If unavailable, log it as not run and label any alternative deep manual review separately. Never present a self-review as independent approval. Re-review fixes; avoid repeated review cycles without new evidence. Keep blocked PRs draft, and do not merge automatically. Later experimental changes may be prepared as drafts but cannot be promoted before the baseline and quality gates are satisfied.

The first audit PR #23 is already merged. Start #17 on the current main and stack subsequent PRs against their immediate parent. Do not modify unrelated open PRs.
