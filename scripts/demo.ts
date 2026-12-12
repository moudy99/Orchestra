import { simulate } from "../src/simulate.ts";
import { example } from "./example.ts";

const run = simulate(example);
console.log("Orchestra / Full Team / simulated events only");
for (const [i, step] of run.trace.entries()) {
  const { head, decisions } = example[i] as { head?: string; decisions?: unknown[] };
  console.log(String(i + 1).padStart(2), step.padEnd(10), head ?? "-", decisions ?? "");
}
console.log(run.status, run.reason, "| Review fixes", run.reviews, "| Bug fixes", run.bugs);
if (run.status !== "completed") process.exitCode = 1;
