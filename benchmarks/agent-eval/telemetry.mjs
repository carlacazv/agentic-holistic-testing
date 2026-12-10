// Evidence-backed, offline telemetry. This does not measure a provider or enforce a live budget.
const METRICS = Object.freeze(["elapsed_ms","input_tokens","output_tokens","tool_calls","validation_attempts","cost_usd_micros"]);

export function normalizeTelemetry(input) {
  const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
  if(!record(input)||input.schema_version!==1||!record(input.metrics))throw new TypeError("Invalid telemetry envelope");
  const unknown=Object.keys(input.metrics).filter(k=>!METRICS.includes(k));
  if(unknown.length)throw new TypeError(`Unknown telemetry metric: ${unknown[0]}`);
  const normalized={};
  for(const key of METRICS){
    const value=Object.hasOwn(input.metrics,key)?input.metrics[key]:null;
    if(value===null){normalized[key]=null;continue}
    if(!record(value)||!Number.isSafeInteger(value.value)||value.value<0||!["provider","runtime"].includes(value.source)||typeof value.source_sha256!=="string"||!/^[a-f0-9]{64}$/.test(value.source_sha256))throw new TypeError(`Invalid measured telemetry: ${key}`);
    normalized[key]={value:value.value,source:value.source,source_sha256:value.source_sha256};
  }
  return {schema_version:1,metrics:normalized};
}

export function resourceStatus(telemetry,limits) {
  const actual=normalizeTelemetry(telemetry).metrics;
  if(limits===null||typeof limits!=="object"||Array.isArray(limits))throw new TypeError("Expected resource limits");
  const signals={};
  for(const [key,limit] of Object.entries(limits)){
    if(!METRICS.includes(key)||!Number.isSafeInteger(limit)||limit<0)throw new TypeError(`Invalid limit: ${key}`);
    const used=actual[key]?.value??null;
    signals[key]={limit,used,remaining:used===null?null:Math.max(0,limit-used),status:used===null?"unknown":used>=limit?"exhausted":"available"};
  }
  const states=Object.values(signals).map(x=>x.status);
  return {status:states.includes("exhausted")?"exhausted":states.includes("unknown")?"unknown":states.length?"available":"not-configured",signals};
}

export function summarizeTelemetry(report,byExecution) {
  if(!report||!Array.isArray(report.rows)||!Number.isSafeInteger(report.scheduled)||report.scheduled<1||report.rows.length!==report.scheduled)throw new TypeError("Expected evaluation score report");
  if(byExecution===null||typeof byExecution!=="object"||Array.isArray(byExecution))throw new TypeError("Expected telemetry map by execution ID");
  const ids=report.rows.map(x=>x.execution_id).filter(x=>x!==null);
  if(ids.some(x=>typeof x!=="string"||!x.length)||new Set(ids).size!==ids.length)throw new TypeError("Invalid execution IDs");
  const known=new Set(ids);
  for(const id of Object.keys(byExecution))if(!known.has(id))throw new TypeError(`Unexpected execution telemetry: ${id}`);
  const totals=Object.fromEntries(METRICS.map(key=>[key,{observed:0,observed_sum:0}]));
  let successful=0;
  for(const row of report.rows){
    if(!["passed","failed","incomplete"].includes(row.status)||row.status!=="incomplete"&&row.execution_id===null)throw new TypeError("Invalid row status");
    if(row.status==="passed")successful++;
    const hasMeasurement = row.execution_id !== null && Object.hasOwn(byExecution, row.execution_id);
    const input = hasMeasurement ? byExecution[row.execution_id] : {schema_version:1,metrics:{}};
    if (hasMeasurement && (!input || input.execution_id !== row.execution_id || typeof row.trace_sha256 !== "string" || !/^[a-f0-9]{64}$/.test(row.trace_sha256) || input.trace_sha256 !== row.trace_sha256)) {
      throw new TypeError(`Telemetry execution provenance mismatch: ${row.execution_id}`);
    }
    const telemetry=normalizeTelemetry(input).metrics;
    for(const key of METRICS){
      if(telemetry[key]===null)continue;
      const total=totals[key];
      const next=total.observed_sum+telemetry[key].value;
      if(!Number.isSafeInteger(next))throw new TypeError(`Telemetry total overflow: ${key}`);
      total.observed++;total.observed_sum=next;
    }
  }
  for(const total of Object.values(totals)){
    total.missing=report.scheduled-total.observed;
    total.total=total.missing===0?total.observed_sum:null;
    if(total.observed===0)total.observed_sum=null;
  }
  const cost=totals.cost_usd_micros.total;
  return {scheduled:report.scheduled,successful,metrics:totals,cost_per_success_usd_micros:cost!==null&&successful>0&&report.rows.every(row=>row.status!=="incomplete")?cost/successful:null};
}
