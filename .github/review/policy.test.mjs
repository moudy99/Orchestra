import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eligible,
  alreadyReviewed,
  marker,
  reviewConfig,
  findingsFromOutput,
  reviewBody,
} from "./policy.mjs";

const run = { head_repository: { id: 8 }, head_branch: "change", head_sha: "123abc" };
const pr = {
  state: "open",
  base: { repo: { full_name: "org/app" } },
  head: { repo: { id: 8 }, ref: "change", sha: "123abc" },
};
const finding = {
  severity: "high",
  location: "a.ts:14",
  problem: "Missing guard",
  fix: "Check identity",
};
const stream = (findings, reason = "stop") =>
  [
    { type: "text", part: { text: JSON.stringify({ findings }) } },
    { type: "step_finish", part: { reason } },
  ]
    .map((line) => JSON.stringify(line))
    .join("\n");

test("only match current head, branch, repo and open status", () => {
  assert.ok(eligible(pr, run, "org/app"));
  for (const part of [{ sha: "old" }, { ref: "other" }, { repo: { id: 7 } }])
    assert.ok(!eligible({ ...pr, head: { ...pr.head, ...part } }, run, "org/app"));
  assert.ok(!eligible({ ...pr, state: "closed" }, run, "org/app"));
  assert.ok(!eligible(pr, run, "other/app"));
});
test("a user cannot spoof a bot review marker", () => {
  const previous = (login) => [{ user: { login }, body: marker(run.head_sha) }];
  assert.ok(!alreadyReviewed(previous("other"), run.head_sha));
  assert.ok(alreadyReviewed(previous("github-actions[bot]"), run.head_sha));
  assert.ok(!alreadyReviewed(previous("github-actions[bot]"), "next"));
});
test("generic key, no tools and no credentials in custom URL", () => {
  const config = reviewConfig("custom/org/model", "https://example.org/v1");
  assert.deepEqual(config.providers.custom.env, ["PROVIDER_KEY"]);
  assert.deepEqual(config.permissions, [{ action: "*", resource: "*", effect: "deny" }]);
  assert.ok(config.providers.custom.models["org/model"]);
  assert.deepEqual(reviewConfig("anthropic/model").providers.anthropic.env, ["PROVIDER_KEY"]);
  for (const bad of [
    "",
    "http://example.org",
    "https://key@example.org",
    "https://example.org?token=x",
  ])
    assert.throws(() => reviewConfig("custom/example", bad));
  assert.throws(() => reviewConfig("no-provider"));
});
test("reject malformed, incomplete or tool-using reviewer responses", () => {
  assert.deepEqual(findingsFromOutput(stream([finding])), [finding]);
  assert.deepEqual(findingsFromOutput(stream([])), []);
  for (const output of [
    "invalid",
    stream([], "length"),
    stream([{}]),
    stream(Array(9).fill(finding)),
    '{"type":"tool_use"}\n' + stream([]),
  ])
    assert.throws(() => findingsFromOutput(output));
});
test("flag incomplete diffs and neutralize mentions and Markdown from model output", () => {
  const body = reviewBody(run.head_sha, [{ ...finding, problem: "```\n@team <img>" }], true);
  assert.match(body, /Partial review/);
  assert.doesNotMatch(body, /@team|<img>/);
  assert.ok(body.includes(marker(run.head_sha)));
});
