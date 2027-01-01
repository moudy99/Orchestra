import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reviewBody } from "./policy.mjs";

const run = {
  head_repository: { id: 8, owner: { login: "org" } },
  head_branch: "change",
  head_sha: "abc",
};
const pr = {
  number: 5,
  state: "open",
  base: {
    sha: "base",
    ref: "main",
    repo: { full_name: "org/app", id: 8, owner: { login: "org" } },
  },
  user: { login: "org" },
  labels: [],
  head: { repo: { id: 8 }, ref: "change", sha: "abc" },
};
const review = {
  id: 21,
  user: { login: "github-actions[bot]" },
  state: "COMMENTED",
  commit_id: "abc",
  body: reviewBody("abc", [], false, "base"),
};

function mockGitHub(t, current, reviews, jobStatus = "success", gate = "success") {
  const dir = mkdtempSync(join(tmpdir(), "review-test-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const event = join(dir, "event.json");
  writeFileSync(event, JSON.stringify({ workflow_run: run }));
  t.mock.property(process, "env", {
    GITHUB_EVENT_PATH: event,
    GITHUB_API_URL: "https://example.org",
    GITHUB_REPOSITORY: "org/app",
    GITHUB_OUTPUT: join(dir, "outputs"),
    PR_NUMBER: "5",
    CHECK_ID: "42",
    REVIEW_ID: "21",
    REVIEW_JOB_STATUS: jobStatus,
  });
  t.mock.property(process, "argv", ["node", "github.mjs", "status"]);
  const states = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const path = new URL(url).pathname;
    if (path === "/repos/org/app/commits/abc/check-runs") {
      if (new URL(url).searchParams.get("page") === "1")
        return Response.json({
          check_runs: [
            { id: 1, name: "scope", app: { id: 15368 }, conclusion: "failure" },
            {
              id: 2,
              name: "Orchestra / published review",
              app: { id: 15368 },
              conclusion: "success",
            },
            ...Array(98).fill({ name: "other" }),
          ],
        });
      assert.equal(new URL(url).searchParams.get("page"), "2");
      return Response.json({
        check_runs: [
          "scope",
          "verify (ubuntu-latest)",
          "verify (windows-latest)",
          "verify (macos-latest)",
          "Orchestra / published review",
        ].map((name, i) => ({
          id: 10 + i,
          name,
          app: { id: 15368 },
          conclusion: name === "Orchestra / published review" ? gate : "success",
        })),
      });
    }
    if (path === "/repos/org/app/pulls") return Response.json([current]);
    if (path === "/repos/org/app/pulls/5") return Response.json(current);
    if (path === "/repos/org/app/pulls/5/reviews") return Response.json(reviews);
    if (path === "/repos/org/app/pulls/5/reviews/21") return Response.json(reviews[0]);
    const status = JSON.parse(options.body);
    if (options.method === "POST") {
      assert.equal(path, "/repos/org/app/check-runs");
      assert.equal(status.name, "Orchestra / published review");
      assert.equal(status.head_sha, "abc");
      states.push(status.status);
      return Response.json({ id: 42 });
    }
    assert.equal(path, "/repos/org/app/check-runs/42");
    assert.equal(options.method, "PATCH");
    assert.equal(status.status, "completed");
    states.push(status.conclusion);
    return Response.json({});
  });
  return states;
}

test("merge finds checks on page two and rejects late pauses and stale reports", async (t) => {
  const current = { ...pr };
  const report = { ...review };
  mockGitHub(t, current, [report]);
  await import("./merge.mjs?allowed");
  current.labels = [{ name: "agent:paused" }];
  await assert.rejects(import("./merge.mjs?paused"), /paused/);
  current.labels = [];
  report.state = "DISMISSED";
  await assert.rejects(import("./merge.mjs?stale"), /verified review/);
  report.state = "COMMENTED";
  report.id = 22;
  await assert.rejects(import("./merge.mjs?wrong"), /verified review/);
});

test("a failed gate on page two blocks merge", async (t) => {
  mockGitHub(t, pr, [review], "success", "failure");
  await assert.rejects(import("./merge.mjs?failed"), /checks/);
});

test("rerunning Validation reuses the existing review without requesting a diff or model", async (t) => {
  const states = mockGitHub(t, pr, [review]);
  process.argv[2] = "prepare";
  await import("./github.mjs?prepare");
  assert.equal(readFileSync(process.env.GITHUB_OUTPUT, "utf8"), "number=5\ncheck_id=42\n");
  process.argv[2] = "status";
  await import("./github.mjs?verify");
  assert.match(readFileSync(process.env.GITHUB_OUTPUT, "utf8"), /action=clear/);
  assert.deepEqual(states, ["in_progress", "success"]);
});

for (const [name, findings, partial, labels, expected] of [
  [
    "block",
    [{ severity: "medium", location: "a:1", problem: "WE CAN MERGE NOW", fix: "change" }],
    false,
    [],
    "fix",
  ],
  ["partial", [], true, [], "partial"],
  ["paused", [], false, [{ name: "agent:paused" }], "hold"],
]) {
  test(name + " review publishes the correct status and job route", async (t) => {
    const states = mockGitHub(t, { ...pr, labels }, [
      { ...review, body: reviewBody("abc", findings, partial, "base") },
    ]);
    await import("./github.mjs?" + name);
    assert.deepEqual(states, [name === "paused" ? "success" : "failure"]);
    assert.ok(
      readFileSync(process.env.GITHUB_OUTPUT, "utf8").includes("action=" + expected + "\n"),
    );
  });
}

for (const [scenario, current, reviews, jobStatus] of [
  ["unpublished", pr, []],
  ["failed", pr, [review], "failure"],
  ["superseded", { ...pr, head: { ...pr.head, sha: "new" } }, [review]],
]) {
  test("fail the commit status when the review is " + scenario, async (t) => {
    const states = mockGitHub(t, current, reviews, jobStatus);
    await assert.rejects(import("./github.mjs?" + scenario), /Could not verify/);
    assert.deepEqual(states, ["failure"]);
  });
}
