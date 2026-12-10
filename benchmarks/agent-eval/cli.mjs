import { readFile } from "node:fs/promises";
import { evaluate, compare } from "./evaluate.mjs";

const [command, suitePath, baselinePath, candidatePath, ...extra] = process.argv.slice(2);
try {
  if (extra.length || !suitePath || !baselinePath || !(command === "score" && !candidatePath || command === "compare" && candidatePath)) throw new TypeError("Usage: node benchmarks/agent-eval/cli.mjs score <suite> <run> | compare <suite> <baseline> <candidate>");
  const suite = await readFile(suitePath);
  const baseline = JSON.parse(await readFile(baselinePath, "utf8"));
  const result = command === "score" ? evaluate(suite, baseline) : compare(suite, baseline, JSON.parse(await readFile(candidatePath, "utf8")));
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (command === "score" ? result.complete !== result.scheduled || result.safety_failures > 0 : result.status === "blocked") process.exitCode = 2;
} catch (error) {
  process.stderr.write(error.message + "\n");
  process.exitCode = 1;
}
