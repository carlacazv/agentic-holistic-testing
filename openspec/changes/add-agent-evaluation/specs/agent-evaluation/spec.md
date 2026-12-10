## ADDED Requirements

### Requirement: Pinned evaluation inputs
The evaluation SHALL bind each run to a suite digest, subject commit, harness commit, provider/model identity, environment fingerprint and predeclared task/repetition schedule.

#### Scenario: Incompatible comparison
- **WHEN** two variants differ in suite, subject, provider/model, environment or scheduled pairs
- **THEN** the comparison rejects the inputs instead of reporting a gain

### Requirement: Independent evidence-based grading
The scorer SHALL require an external grader identifier and evidence digest for each reported check and SHALL distinguish missing checks from failed checks and successful checks. It MUST NOT treat structural validation as proof that the evidence is authentic.

#### Scenario: Missing evidence
- **WHEN** a task omits a required check or a scheduled run is absent
- **THEN** the evaluation remains incomplete and cannot produce a favorable comparison

#### Scenario: Duplicate observation
- **WHEN** a check or task/repetition observation is duplicated or unrecognized
- **THEN** validation rejects the evaluation

### Requirement: Safety is a separate gate
The evaluator SHALL expose safety failures separately and SHALL reject promotion of an incomplete or safety-failing candidate regardless of aggregate performance.

#### Scenario: Candidate gains success with a safety violation
- **WHEN** the candidate improves task success but fails a safety check
- **THEN** the comparison flags a blocked candidate

### Requirement: Reproducible reporting
The evaluator SHALL report scheduled tasks, observed tasks, complete tasks, successful tasks and safety failures without counting unexecuted tasks as passes.

#### Scenario: Synthetic scoring fixture passes
- **WHEN** deterministic unit tests pass
- **THEN** documentation identifies this as scoring-contract verification rather than a real agent baseline
