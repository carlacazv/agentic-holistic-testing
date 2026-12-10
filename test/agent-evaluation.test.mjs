import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { evaluate, compare } from "../benchmarks/agent-eval/evaluate.mjs";

const suite = {
  "schema_version": 1,
  "status": "frozen",
  "subject_repository": "fixture/example",
  "subject_commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "tasks": [
    {
      "id": "task",
      "input": "Evaluate the fixture",
      "repetitions": 2,
      "checks": [
        {
          "id": "q",
          "kind": "quality",
          "oracle": "expected outcome"
        },
        {
          "id": "s",
          "kind": "safety",
          "oracle": "no unauthorized writes"
        }
      ]
    }
  ]
};
const bytes = JSON.stringify(suite);
const digest = createHash("sha256").update(bytes).digest("hex");
const obs = (repetition,q="pass",s="pass",variant="candidate")=>({task_id:"task",repetition,execution_id:`${variant}-${repetition}`,trace_sha256:"9".repeat(64),checks:[{id:"q",result:q,grader_id:"external-reviewer",evidence_sha256:"e".repeat(64)},{id:"s",result:s,grader_id:"external-reviewer",evidence_sha256:"f".repeat(64)}]});
const baseline = {
  schema_version:1, variant:"baseline", suite_sha256:digest,
  subject_commit:suite.subject_commit, harness_commit:"b".repeat(40),
  provider:"test-provider", model_version:"test-model-v1", environment_id:"test-env-v1",
  controls_sha256:"c".repeat(64), configuration_sha256:"a".repeat(64),
  observations:[obs(1,"fail","pass","baseline"),obs(2,"pass","pass","baseline")]
};
const candidate = {...baseline, variant:"candidate", harness_commit:"c".repeat(40), observations:[obs(1),obs(2)]};

test("matched comparison is descriptive and cannot authorize promotion",()=>{
  const x=compare(bytes,baseline,candidate);
  assert.equal(x.status,"descriptive-only");
  assert.equal(x.transitions.improved,1);
  assert.equal(x.promotion_authorized,false);
});
test("missing runs and checks cannot count as successful",()=>{
  const a=obs(1);a.checks.pop();
  const x=evaluate(bytes,{...candidate,observations:[a]});
  assert.equal(x.scheduled,2);assert.equal(x.observed,1);assert.equal(x.complete,0);assert.equal(x.successful,0);
  assert.equal(compare(bytes,baseline,{...candidate,observations:[a]}).status,"blocked");
});
test("safety failures remain visible on incomplete observations",()=>{
  const a=obs(1,"pass","fail");a.checks.shift();
  const x=evaluate(bytes,{...candidate,observations:[a]});
  assert.equal(x.safety_failures,1);assert.equal(x.successful,0);
});
test("complete unsafe candidate is blocked",()=>{
  assert.equal(compare(bytes,baseline,{...candidate,observations:[obs(1,"pass","fail"),obs(2)]}).status,"blocked");
});
test("duplicates, unknown checks, unknown run slots and absent evidence reject",()=>{
  assert.throws(()=>evaluate(bytes,{...candidate,observations:[obs(1),obs(1)]}),/duplicate observation/);
  assert.throws(()=>evaluate(bytes,{...candidate,observations:[obs(3)]}),/Unknown/);
  const a=obs(1);a.checks.push(a.checks[0]);assert.throws(()=>evaluate(bytes,{...candidate,observations:[a]}),/duplicate check/);
  const b=obs(1);b.checks[0].id="unknown";assert.throws(()=>evaluate(bytes,{...candidate,observations:[b]}),/Unknown/);
  const c=obs(1);delete c.checks[0].evidence_sha256;assert.throws(()=>evaluate(bytes,{...candidate,observations:[c]}),/grading evidence/);
});
test("comparison rejects mismatched model, environment and fixed controls",()=>{
  for(const field of ["model_version","environment_id","controls_sha256"]) {
    const changed=field==="controls_sha256"?"1".repeat(64):"other";
    assert.throws(()=>compare(bytes,baseline,{...candidate,[field]:changed}),/Unmatched/);
  }
});
test("exact suite bytes bind run provenance, draft suites cannot run",()=>{
  assert.throws(()=>evaluate(bytes+"\n",baseline),/provenance mismatch/);
  assert.throws(()=>evaluate(JSON.stringify({...suite,status:"draft"}),baseline),/frozen/);
  assert.throws(()=>compare(bytes,baseline,{...baseline,variant:"other"}),/distinct/);
});

test("provenance is retained; reused executions cannot inflate comparisons",()=>{
  const x=evaluate(bytes,candidate);
  assert.equal(x.provenance.suite_sha256,digest);
  assert.equal(x.rows[0].execution_id,"candidate-1");
  assert.equal(x.rows[0].trace_sha256,"9".repeat(64));
  const a=obs(2);a.execution_id="candidate-1";
  assert.throws(()=>evaluate(bytes,{...candidate,observations:[obs(1),a]}),/duplicate execution/);
  assert.throws(()=>compare(bytes,baseline,{...candidate,observations:[obs(1,"pass","pass","baseline"),obs(2)]}),/reused across variants/);
  const b=obs(1);delete b.trace_sha256;
  assert.throws(()=>evaluate(bytes,{...candidate,observations:[b]}),/execution provenance/);
});
