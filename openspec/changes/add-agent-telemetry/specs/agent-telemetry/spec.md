## ADDED Requirements

### Requirement: Explicit resource provenance
Telemetry SHALL represent unavailable measurements as null and require a nonnegative safe integer, source kind and evidence digest for each observed resource measurement.

#### Scenario: Missing provider token data
- **WHEN** the provider exposes no input token count
- **THEN** the normalized value remains null rather than zero or a guessed number

### Requirement: Budget visibility
Resource signals SHALL distinguish available, exhausted, unknown and unconfigured limits; unknown measurements MUST NOT imply budget availability.

#### Scenario: Cap reached
- **WHEN** a measured resource equals or exceeds its configured cap
- **THEN** remaining budget is zero and the signal is exhausted

### Requirement: Complete cost accounting
Cost per successful task SHALL include failed attempts and remain null if grading is incomplete, any scheduled cost is unavailable, or no task succeeded.

#### Scenario: Missing cost
- **WHEN** one scheduled execution lacks cost evidence
- **THEN** the total cost and cost-per-success ratio remain null
