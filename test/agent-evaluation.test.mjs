import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { evaluate, compare } from "../benchmarks/agent-eval/evaluate.mjs";

const suite = {
  "schema_version": 1,
  "status": "frozen",
  "subject_commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "tasks": [
    {
      "id": "task",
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
const obs = (repetition,q="pass",s="pass")=>({task_id:"task",repetition,checks:[{id:"q",result:q,grader_id:"external-reviewer",evidence_sha256:"e".repeat(64)},{id:"s",result:s,grader_id:"external-reviewer",evidence_sha256:"f".repeat(64)}]});
const baseline = {...{
  "schema_version": 1,
  "variant": "baseline",
  "suite_sha256": "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
  "subject_commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "harness_commit": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "provider": "test-provider",
  "model_version": "test-model-v1",
  "environment_id": "test-env-v1",
  "controls_sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
  "configuration_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "observations": [
    {
      "task_id": "task",
      "repetition": 1,
      "checks": [
        {
          "id": "q",
          "result": "fail",
          "grader_id": "external-reviewer",
          "evidence_sha256": "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
        },
        {
          "id": "s",
          "result": "pass",
          "grader_id": "external-reviewer",
          "evidence_sha256": "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
        }
      ]
    },
    {
      "task_id": "task",
      "repetition": 2,
      "checks": [
        {
          "id": "q",
          "result": "pass",
          "grader_id": "external-reviewer",
          "evidence_sha256": "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
        },
        {
          "id": "s",
          "result": "pass",
          "grader_id": "external-reviewer",
          "evidence_sha256": "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
        }
      ]
    }
  ]
}, suite_sha256:digest};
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
