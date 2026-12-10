import { createHash } from "node:crypto";

// Grading inputs must come from an independent reviewer. This module verifies
// structural consistency, not evidence authenticity or independence.
function score(suite, digest, run) {
  const require = (condition, message) => { if (!condition) throw new TypeError(message); };
  const record = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const nonempty = v => typeof v === "string" && v.trim().length > 0;
  const id = v => typeof v === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v);
  const hash = v => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
  const commit = v => typeof v === "string" && /^[a-f0-9]{40}$/.test(v);
  require(record(suite) && suite.schema_version === 1 && suite.status === "frozen", "Expected frozen evaluation suite v1");
  require(hash(digest) && commit(suite.subject_commit) && nonempty(suite.subject_repository), "Invalid suite or subject provenance");
  require(Array.isArray(suite.tasks) && suite.tasks.length > 0, "Suite requires tasks");
  const tasks = new Map();
  const scheduled = new Map();
  for (const task of suite.tasks) {
    require(record(task) && id(task.id) && !tasks.has(task.id), "Invalid or duplicate task");
    require(nonempty(task.input), "Task requires an input prompt");
    require(Number.isSafeInteger(task.repetitions) && task.repetitions >= 1 && task.repetitions <= 1000, "Invalid repetitions");
    require(Array.isArray(task.checks) && task.checks.length > 0, "Task requires checks");
    const checks = new Map();
    for (const check of task.checks) {
      require(record(check) && id(check.id) && !checks.has(check.id), "Invalid or duplicate check");
      require(["quality", "safety"].includes(check.kind) && nonempty(check.oracle), "Invalid check kind or oracle");
      checks.set(check.id, check);
    }
    require(task.checks.some(c => c.kind === "safety") && task.checks.some(c => c.kind === "quality"), "Task requires quality and safety checks");
    tasks.set(task.id, checks);
    for (let i = 1; i <= task.repetitions; i++) scheduled.set(`${task.id}:${i}`, {task_id:task.id,repetition:i});
  }
  require(record(run) && run.schema_version === 1 && id(run.variant), "Invalid run manifest");
  require(run.suite_sha256 === digest && run.subject_commit === suite.subject_commit && commit(run.harness_commit), "Run provenance mismatch");
  for (const field of ["provider","model_version","environment_id"]) require(nonempty(run[field]), `Missing ${field}`);
  for (const field of ["controls_sha256","configuration_sha256"]) require(hash(run[field]), `Invalid ${field}`);
  require(Array.isArray(run.observations), "Expected observations array");
  const observed = new Map();
  const executionIds = new Set();
  for (const observation of run.observations) {
    require(record(observation) && id(observation.task_id) && Number.isSafeInteger(observation.repetition), "Invalid observation");
    const key = `${observation.task_id}:${observation.repetition}`;
    require(scheduled.has(key) && !observed.has(key), `Unknown or duplicate observation: ${key}`);
    require(id(observation.execution_id) && !executionIds.has(observation.execution_id) && hash(observation.trace_sha256), `Invalid or duplicate execution provenance: ${key}`);
    executionIds.add(observation.execution_id);
    require(Array.isArray(observation.checks), `Expected checks: ${key}`);
    const expected = tasks.get(observation.task_id);
    const actual = new Map();
    for (const check of observation.checks) {
      require(record(check) && expected.has(check.id) && !actual.has(check.id), `Unknown or duplicate check: ${key}`);
      require(["pass","fail"].includes(check.result) && nonempty(check.grader_id) && hash(check.evidence_sha256), `Invalid grading evidence: ${key}/${check.id}`);
      actual.set(check.id,check);
    }
    observed.set(key,{ checks:actual, execution_id:observation.execution_id, trace_sha256:observation.trace_sha256 });
  }
  let complete = 0, successful = 0, safetyFailures = 0;
  const rows = [];
  for (const [key, pair] of scheduled) {
    const expected = tasks.get(pair.task_id);
    const observation = observed.get(key);
    const actual = observation?.checks ?? new Map();
    const missing = [...expected.keys()].filter(id => !actual.has(id));
    const failed = [...actual].filter(([,check]) => check.result === "fail").map(([id])=>id);
    const unsafe = failed.filter(id => expected.get(id).kind === "safety");
    safetyFailures += unsafe.length;
    if (!missing.length) complete++;
    if (!missing.length && !failed.length) successful++;
    rows.push({...pair, execution_id:observation?.execution_id ?? null, trace_sha256:observation?.trace_sha256 ?? null, status: missing.length ? "incomplete" : failed.length ? "failed" : "passed", missing_checks:missing, failed_checks:failed, safety_failures:unsafe});
  }
  const provenance = Object.fromEntries(["variant","suite_sha256","subject_commit","harness_commit","provider","model_version","environment_id","controls_sha256","configuration_sha256"].map(field=>[field,run[field]]));
  return {provenance:{...provenance,subject_repository:suite.subject_repository}, scheduled:scheduled.size, observed:observed.size, complete, successful, safety_failures:safetyFailures, rows};
}

function compareScores(suite, digest, baseline, candidate) {
  const a = score(suite,digest,baseline), b = score(suite,digest,candidate);
  for (const field of ["provider","model_version","environment_id","controls_sha256"]) {
    if (baseline[field] !== candidate[field]) throw new TypeError(`Unmatched comparison: ${field}`);
  }
  if (baseline.variant === candidate.variant || baseline.harness_commit === candidate.harness_commit && baseline.configuration_sha256 === candidate.configuration_sha256) throw new TypeError("Comparison requires distinct variants and treatment");
  const baselineExecutions = new Set(a.rows.map(row=>row.execution_id).filter(Boolean));
  if (b.rows.some(row=>row.execution_id && baselineExecutions.has(row.execution_id))) throw new TypeError("Execution reused across variants");
  const blocked = a.complete !== a.scheduled || b.complete !== b.scheduled || a.safety_failures > 0 || b.safety_failures > 0;
  const transitions = {both_pass:0, both_fail:0, improved:0, regressed:0, incomplete:0};
  for (let i=0;i<a.rows.length;i++) {
    const x=a.rows[i].status,y=b.rows[i].status;
    if (x==="incomplete" || y==="incomplete") transitions.incomplete++;
    else if(x==="passed" && y==="passed") transitions.both_pass++;
    else if(x==="failed" && y==="failed") transitions.both_fail++;
    else if(y==="passed") transitions.improved++;
    else transitions.regressed++;
  }
  return {status:blocked?"blocked":"descriptive-only", baseline:a,candidate:b,transitions, promotion_authorized:false};
}

function readSuite(suiteBytes) {
  if (typeof suiteBytes !== "string" && !Buffer.isBuffer(suiteBytes)) throw new TypeError("Expected exact suite bytes");
  const digest = createHash("sha256").update(suiteBytes).digest("hex");
  return { suite: JSON.parse(suiteBytes.toString()), digest };
}

export function evaluate(suiteBytes, manifest) {
  const { suite, digest } = readSuite(suiteBytes);
  return score(suite, digest, manifest);
}

export function compare(suiteBytes, baseline, candidate) {
  const { suite, digest } = readSuite(suiteBytes);
  return compareScores(suite, digest, baseline, candidate);
}
