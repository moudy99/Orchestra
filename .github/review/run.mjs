import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { reviewConfig, findingsFromOutput } from "./policy.mjs";

const { RUNNER_TEMP, MODEL, BASE_URL, PROVIDER_KEY } = process.env;
const minutes = process.env.REVIEW_TIMEOUT_MINUTES;
const timeout = minutes ? Number(minutes) * 60_000 : undefined;
if (minutes && (!Number.isSafeInteger(timeout) || timeout <= 0))
  throw Error("Invalid REVIEW_TIMEOUT_MINUTES");
const home = mkdtempSync(join(RUNNER_TEMP, "orchestra-review-"));
const config = reviewConfig(MODEL, BASE_URL);
writeFileSync(join(home, "opencode.json"), JSON.stringify(config));
const prompt = readFileSync(new URL("./prompt.md", import.meta.url), "utf8");
const input = readFileSync(join(RUNNER_TEMP, "input.json"), "utf8");
const result = spawnSync(
  join(RUNNER_TEMP, "opencode"),
  ["run", "--standalone", "--title", "Orchestra review", "--format", "json", "--model", MODEL],
  {
    cwd: home,
    timeout,
    killSignal: "SIGKILL",
    encoding: "utf8",
    input: prompt + "\nUNTRUSTED DIFF DATA\n" + input,
    env: { HOME: home, PATH: process.env.PATH, PROVIDER_KEY },
    maxBuffer: 2_000_000,
  },
);
if (result.error?.code === "ETIMEDOUT") throw Error("Review exceeded configured limit.");
if (result.status !== 0)
  throw Error("OpenCode review failed. Verify MODEL, BASE_URL and PROVIDER_KEY.");
try {
  const data = JSON.stringify(findingsFromOutput(result.stdout));
  if (data.includes(PROVIDER_KEY)) throw Error("Sensitive output");
  writeFileSync(join(RUNNER_TEMP, "findings.json"), data);
} catch (error) {
  const reasons = [
    "Unexpected CLI event",
    "Incomplete CLI review",
    "Expected up to eight findings",
    "Unknown severity",
    "Malformed finding",
    "Sensitive output",
  ];
  const reason = reasons.find((label) => label === error.message) ?? "Invalid review data";
  throw Error(reason + ". No review posted.");
}
