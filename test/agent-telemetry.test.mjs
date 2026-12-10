import assert from "node:assert/strict";
import test from "node:test";
import { normalizeTelemetry, resourceStatus, summarizeTelemetry } from "../benchmarks/agent-eval/telemetry.mjs";
const empty={schema_version:1,metrics:{}};
const measured=(v)=>({value:v,source:"runtime",source_sha256:"a".repeat(64)});
const tel=(v)=>({schema_version:1,metrics:{cost_usd_micros:measured(v),elapsed_ms:measured(10)}});
const trace="9".repeat(64);
const report={scheduled:2,rows:[{execution_id:"a",trace_sha256:trace,status:"passed"},{execution_id:"b",trace_sha256:trace,status:"failed"}]};
const bound=(id,v)=>({...tel(v),execution_id:id,trace_sha256:trace});
test("unknown telemetry is null, measured zero is distinct",()=>{
  assert.equal(normalizeTelemetry(empty).metrics.input_tokens,null);
  assert.equal(normalizeTelemetry(tel(0)).metrics.cost_usd_micros.value,0);
});
test("invalid source, digest, value and metric reject",()=>{
  for(const item of [{...measured(1),value:-1},{...measured(1),value:1.5},{...measured(1),source:"guess"},{...measured(1),source_sha256:"x"}]){
    assert.throws(()=>normalizeTelemetry({schema_version:1,metrics:{tool_calls:item}}),/Invalid measured/);
  }
  assert.throws(()=>normalizeTelemetry({schema_version:1,metrics:{invented:measured(1)}}),/Unknown/);
});
test("budget status is explicit, zero is a valid cap",()=>{
  assert.equal(resourceStatus(empty,{input_tokens:100}).status,"unknown");
  assert.equal(resourceStatus(tel(10),{cost_usd_micros:10,input_tokens:100}).status,"exhausted");
  assert.equal(resourceStatus(tel(0),{cost_usd_micros:0}).status,"exhausted");
  assert.equal(resourceStatus(tel(5),{cost_usd_micros:10}).signals.cost_usd_micros.remaining,5);
  assert.equal(resourceStatus(empty,{}).status,"not-configured");
});
test("partial coverage cannot yield a complete cost",()=>{
  const x=summarizeTelemetry(report,{a:bound("a",10)});
  assert.equal(x.metrics.cost_usd_micros.missing,1);
  assert.equal(x.metrics.cost_usd_micros.total,null);
  assert.equal(x.cost_per_success_usd_micros,null);
  assert.equal(x.metrics.input_tokens.observed_sum,null);
});
test("all attempts count; no successful or incomplete runs give no ratio",()=>{
  assert.equal(summarizeTelemetry(report,{a:bound("a",10),b:bound("b",20)}).cost_per_success_usd_micros,30);
  assert.equal(summarizeTelemetry({...report,rows:report.rows.map(x=>({...x,status:"failed"}))},{a:bound("a",10),b:bound("b",20)}).cost_per_success_usd_micros,null);
  assert.equal(summarizeTelemetry({...report,rows:[report.rows[0],{...report.rows[1],status:"incomplete"}]},{a:bound("a",10),b:bound("b",20)}).cost_per_success_usd_micros,null);
});
test("unexpected IDs, duplicate execution and overflowing totals reject",()=>{
  assert.throws(()=>summarizeTelemetry(report,{c:tel(10)}),/Unexpected/);
  assert.throws(()=>summarizeTelemetry({...report,rows:[report.rows[0],report.rows[0]]},{}),/execution IDs/);
  assert.throws(()=>summarizeTelemetry(report,{a:bound("a",Number.MAX_SAFE_INTEGER),b:bound("b",1)}),/overflow/);
});

test("rejects telemetry attributed to a different execution or trace",()=>{
  assert.throws(()=>summarizeTelemetry(report,{a:bound("b",10)}),/provenance mismatch/);
  assert.throws(()=>summarizeTelemetry(report,{a:{...bound("a",10),trace_sha256:"8".repeat(64)}}),/provenance mismatch/);
  assert.throws(()=>summarizeTelemetry(report,{a:tel(10)}),/provenance mismatch/);
});
