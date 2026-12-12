import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eligible,
  publishedReview,
  verdict,
  canAutomate,
  completePatch,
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

test("truncated patches and missing file diffs cannot clear the review", () => {
  const file = { patch: "@@ -1 +1 @@\n-old\n+new", additions: 1, deletions: 1 };
  assert.ok(completePatch(file));
  assert.ok(!completePatch({ ...file, additions: 2 }));
  assert.ok(!completePatch({ ...file, patch: null }));
});

test("medium and above block, lower severities pass only on complete reviews", () => {
  for (const severity of ["critical", "high", "medium", "low", "suggestion"]) {
    const findings = findingsFromOutput(stream([{ ...finding, severity }]));
    const clear = ["low", "suggestion"].includes(severity);
    assert.equal(verdict(findings, false), clear ? "clear" : "fix");
    assert.equal(reviewBody("abc", findings, false, "base").includes("WE CAN MERGE NOW"), clear);
    assert.equal(verdict(findings, true), "partial");
  }
  assert.equal(verdict([], false), "clear");
  assert.equal(verdict([], true), "partial");
  assert.throws(() => findingsFromOutput(stream([{ ...finding, severity: "unrecognized" }])));
});

test("writes require an unpaused owner PR from the same repository targeting main", () => {
  const owned = {
    ...pr,
    base: { ref: "main", repo: { id: 8, owner: { login: "owner" } } },
    user: { login: "owner" },
    labels: [],
  };
  assert.ok(canAutomate(owned));
  for (const change of [
    { draft: true },
    { labels: [{ name: "agent:paused" }] },
    { user: { login: "other" } },
    { head: { repo: { id: 9 }, ref: "change" } },
    { head: { repo: { id: 8 }, ref: "main" } },
    { base: { ...owned.base, ref: "release" } },
  ])
    assert.ok(!canAutomate({ ...owned, ...change }));
});

test("only match current head, branch, repo and open status", () => {
  assert.ok(eligible(pr, run, "org/app"));
  for (const part of [{ sha: "old" }, { ref: "other" }, { repo: { id: 7 } }])
    assert.ok(!eligible({ ...pr, head: { ...pr.head, ...part } }, run, "org/app"));
  assert.ok(!eligible({ ...pr, state: "closed" }, run, "org/app"));
  assert.ok(!eligible(pr, run, "other/app"));
});
test("only a published bot comment with the matching commit and final marker counts", () => {
  const review = {
    user: { login: "github-actions[bot]" },
    state: "COMMENTED",
    commit_id: run.head_sha,
    body: reviewBody(run.head_sha, [finding], false, "base"),
  };
  assert.equal(publishedReview([review], run.head_sha, "base").decision, "fix");
  assert.ok(!publishedReview([review], "next", "base"));
  assert.ok(!publishedReview([review], run.head_sha, "other"));
  for (const change of [
    { user: { login: "other" } },
    { user: null },
    { state: "PENDING" },
    { state: "DISMISSED" },
    { commit_id: "old" },
    { body: marker("old") },
    { body: review.body + "\nquoted marker" },
    { body: null },
  ]) {
    assert.ok(!publishedReview([{ ...review, ...change }], run.head_sha, "base"));
  }
});
test("GLM 5.3 uses low effort and JSON without changing other provider requests", () => {
  const model = "zai-coding-plan/glm-5.3";
  const provider = reviewConfig(model).providers["zai-coding-plan"];
  assert.deepEqual(provider.models["glm-5.3"].body, {
    reasoning_effort: "low",
    response_format: { type: "json_object" },
  });
  assert.equal(reviewConfig("another/glm-5.3").providers.another.models, undefined);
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
  const body = reviewBody(
    run.head_sha,
    [{ ...finding, problem: "```\n@team <img>" }],
    true,
    "base",
  );
  assert.match(body, /Partial review/);
  assert.doesNotMatch(body, /@team|<img>/);
  assert.ok(body.includes(marker(run.head_sha)));
});
