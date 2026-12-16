import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { insideRepository, resolveCommit } from "../src/adapters/git/head.ts";
import { workflowName } from "../src/adapters/t3/orchestra.ts";
import { readOnlyModes } from "../src/adapters/t3/kinds/mode.ts";
import { requestReader } from "../src/adapters/t3/requests.ts";
import { start, stored } from "./support/orchestra.ts";
import { edit, starter } from "./support/workflows.ts";

const stop = { value: { choice: "stop" }, answeredBySession: "session-1" };
const head = "c".repeat(40);

const fullRun: Record<string, unknown> = {
  "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
  "n-plan-1": { plan: "Add a greeting" },
  "n-implement-1": { head, branch: "orchestra/run-1", summary: "Added a greeting" },
  "n-review-1": { head, findings: [] },
  "n-test-1-functional": { head, passedCoverage: true, summary: "ok", bugs: [] },
  "n-test-1-ux": { head, passedCoverage: true, summary: "n/a", bugs: [] },
  "n-test-1-regression": { head, passedCoverage: true, summary: "ok", bugs: [] },
  "n-report-1": { head, report: "Done." },
};

test("the generic engine runs the migrated Full Team to completion", () => {
  const run = start(fullRun, [], {
    extras: { tip: (value: string) => (value ? value : head) },
  });
  assert.equal(run.stopped, undefined, run.stopped);
  const result = run.result as { status: string; head: string; commits: string[] };
  assert.equal(result.status, "completed");
  assert.equal(result.head, head);
  assert.deepEqual(result.commits, [head]);
});

test("the run is titled, tagged and linked to its thread", () => {
  const run = start(fullRun, [], { payload: { threadId: "th-1" } });
  assert.equal(run.definition.name, workflowName);
  assert.equal(run.labels.title[0], "Orchestra · Full Team · Add a greeting t1");
  assert.deepEqual(run.labels.tags[0], ["orchestra", "orch:wf-1", "rev:1", "ticket:t1"]);
  assert.deepEqual(run.labels.subjects, [{ threadId: "th-1" }]);
});

test("a missing orchestration stops before any agent runs", () => {
  const run = start({}, [], { library: undefined });
  assert.equal(run.calls.length, 0);
  assert.match(String(run.stopped), /orchestration not found/);
});

test("a revision whose digest no longer matches stops before any agent runs", () => {
  const damaged = { ...stored(), executionDigest: "0".repeat(64) };
  const run = start({}, [], { library: damaged });
  assert.equal(run.calls.length, 0);
  assert.match(String(run.stopped), /damaged/);
});

test("a writer on the wrong branch is held and never retried on another model", () => {
  const script = {
    "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
    "n-plan-1": { plan: "Add a greeting" },
    "n-implement-1": { head, branch: "someone-else", summary: "wrong branch" },
    "n-implement-1-try2": { head, branch: "someone-else", summary: "wrong branch" },
  };
  const run = start(script, [{ value: { choice: "stop" }, answeredBySession: "s" }]);
  assert.match(String(run.stopped), /did not work on branch orchestra\/run-1/);
  assert.equal(run.calls.filter((call) => call.name.includes("alt")).length, 0);
  assert.equal(run.calls.filter((call) => call.name.startsWith("n-implement")).length, 2);
});

test("a writer that reports no new commit is held", () => {
  const script = {
    "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
    "n-plan-1": { plan: "Add a greeting" },
    "n-implement-1": { head: "b0", branch: "orchestra/run-1", summary: "nothing" },
    "n-implement-1-try2": { head: "b0", branch: "orchestra/run-1", summary: "nothing" },
  };
  const run = start(script, [{ value: { choice: "stop" }, answeredBySession: "s" }]);
  assert.match(String(run.stopped), /no new commit/);
});

test("read-only agents fail safe to approval-required when the thread mode is unknown", () => {
  assert.deepEqual(readOnlyModes, {});
  const run = start(fullRun, []);
  const reader = run.calls.find((call) => call.name.startsWith("n-review-1"));
  assert.ok(reader);
  assert.equal(reader.options.runtimeMode, "approval-required");
  const writer = run.calls.find((call) => call.name.startsWith("n-implement-1"));
  assert.equal("runtimeMode" in (writer?.options ?? {}), false);
});

test("read-only agents follow the thread mode, and a strict thread stays strict", () => {
  for (const mode of ["full-access", "approval-required"]) {
    const run = start(fullRun, [], { payload: { runtimeMode: mode } });
    const reader = run.calls.find((call) => call.name.startsWith("n-review-1"));
    assert.equal(reader?.options.runtimeMode, mode);
  }
});

test("a read-only agent that changes the project folder holds the run", () => {
  let reads = 0;
  const state = () => (++reads > 1 ? "changed" : "same");
  const run = start(fullRun, [stop], { extras: { state } });
  assert.match(String(run.stopped), /analyst may only read, but the project folder changed/);
  assert.equal(run.calls.length, 1);
});

test("read-only agents pass the Git check when the folder is unchanged", () => {
  const run = start(fullRun, [], { extras: { state: () => "same" } });
  assert.equal((run.result as { status: string }).status, "completed");
  const checks = [...run.journal.keys()].filter((name) => name.includes("-git-"));
  assert.ok(checks.includes("n-review-1-git-before") && checks.includes("n-review-1-git-after"));
  assert.equal(
    checks.some((name) => name.startsWith("n-implement")),
    false,
  );
});

function followed() {
  return stored(edit(starter(), (draft) => void (draft.policy = { approval: "follow-thread" })));
}

test("a scope with nothing open goes on without asking the user, whatever the policy", () => {
  for (const library of [stored(), followed()]) {
    const run = start(fullRun, [], { library });
    assert.equal(run.asks.length, 0);
    assert.equal((run.result as { status: string }).status, "completed");
  }
});

test("open questions go to the user, who can only answer them or stop", () => {
  const script = {
    ...fullRun,
    "n-interview-1": { requirements: "R1 greet", openQuestions: ["Who greets whom?"] },
  };
  const run = start(script, [stop]);
  assert.equal(run.asks[0].name.startsWith("n-confirm-1-"), true);
  const data = run.asks[0].options.data as { openQuestions: string[] };
  assert.deepEqual(data.openQuestions, ["Who greets whom?"]);
  const choices = run.asks[0].options.choices as { value: string }[];
  assert.deepEqual(
    choices.map((choice) => choice.value),
    ["revise", "stop"],
  );
  assert.match(String(run.stopped), /stopped by the user/);
});

test("requirements supplied with the request skip the analyst entirely", () => {
  const script = { ...fullRun };
  delete (script as Record<string, unknown>)["n-interview-1"];
  const run = start(script, [], { payload: { requirements: "R1 greet" } });
  assert.equal(run.stopped, undefined, run.stopped);
  assert.equal(run.calls.filter((call) => call.name.startsWith("n-interview")).length, 0);
  assert.equal((run.result as { status: string }).status, "completed");
});

test("an inconclusive bug is settled by an app ruling and the run continues", () => {
  const script = {
    ...fullRun,
    "n-test-1-functional": {
      head,
      passedCoverage: true,
      summary: "one defect",
      bugs: [{ id: "BUG-1", title: "t", reproduction: "r", evidence: "e" }],
    },
    "n-validate-1": {
      head,
      decisions: [{ id: "functional:BUG-1", verdict: "inconclusive", rationale: "unclear" }],
    },
  };
  const run = start(script, [{ value: { choice: "invalid", answeredBySession: "session-1" } }]);
  assert.equal(run.stopped, undefined, run.stopped);
  assert.equal(
    run.asks.some((ask) => ask.name === "n-validate-1-evidence"),
    true,
  );
  assert.equal((run.result as { status: string }).status, "completed");
});

test("the same tester reporting one bug twice is held", () => {
  const bug = { id: "BUG-1", title: "t", reproduction: "r", evidence: "e" };
  const script = {
    ...fullRun,
    "n-test-1-functional": { head, passedCoverage: true, summary: "two", bugs: [bug, bug] },
    "n-test-1-try2-functional": { head, passedCoverage: true, summary: "two", bugs: [bug, bug] },
    "n-test-1-try2-ux": { head, passedCoverage: true, summary: "ok", bugs: [] },
    "n-test-1-try2-regression": { head, passedCoverage: true, summary: "ok", bugs: [] },
  };
  const run = start(script, [stop]);
  assert.match(String(run.stopped), /duplicate bug IDs from functional/);
});

test("a failed analyst pauses the run instead of trying another model", () => {
  const script = { "n-interview-1": new Error("provider refused") };
  const run = start(script, [stop]);
  assert.match(String(run.stopped), /analyst failed: provider refused/);
  assert.equal(run.calls.filter((call) => call.name.includes("alt")).length, 0);
});

test("every later role is told the requirements text is the agreed scope", () => {
  const run = start(fullRun, []);
  for (const name of ["n-plan-1", "n-implement-1", "n-review-1", "n-report-1"]) {
    const brief = String(run.calls.find((call) => call.name === name)?.options.brief);
    assert.match(
      brief,
      /This requirements text is the agreed scope of the run \(revision [0-9a-f]{8}/,
    );
  }
});

test("a run replays from any point of its journal without repeating recorded work", () => {
  const first = start(fullRun, []);
  const recorded = [...first.journal];
  assert.ok(recorded.length > first.calls.length);
  for (let kept = 0; kept <= recorded.length; kept++) {
    const journal = new Map(recorded.slice(0, kept));
    const again = start(fullRun, [], { extras: { journal } });
    assert.deepEqual(again.result, first.result, "prefix " + kept);
    assert.deepEqual([...journal.keys()], [...first.journal.keys()], "prefix " + kept);
  }
});

test("a failed writer still names the run branch in the stop message", () => {
  const script = {
    "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
    "n-plan-1": { plan: "Add a greeting" },
    "n-implement-1": new Error("tool crashed"),
  };
  const run = start(script, [stop]);
  assert.match(String(run.stopped), /implementer failed: tool crashed\. Branch orchestra\/run-1\./);
});

test("a base ref puts the writer and every tester in a worktree of the run branch", () => {
  const run = start(fullRun, [], { payload: { baseRef: "main" } });
  const writer = run.calls.find((call) => call.name === "n-implement-1");
  assert.deepEqual(writer?.options.workspace, { type: "worktree", baseRef: "main" });
  for (const tester of ["n-test-1-functional", "n-test-1-ux", "n-test-1-regression"]) {
    const call = run.calls.find((candidate) => candidate.name === tester);
    assert.deepEqual(call?.options.workspace, {
      type: "worktree",
      baseRef: "orchestra/run-1",
    });
  }
  const reader = run.calls.find((call) => call.name === "n-review-1");
  assert.equal(reader?.options.workspace, undefined);
});

const folderRun: Record<string, unknown> = {
  ...fullRun,
  "n-implement-1": { head: "none", branch: "none", summary: "Created hello.txt" },
  "n-review-1": { head: "none", findings: [] },
  "n-report-1": { head: "none", report: "Done." },
};
const folder = { base: "", repository: false };

test("a project folder outside Git runs to completion with no branch and no commit", () => {
  const run = start(folderRun, [], { extras: folder });
  assert.equal(run.stopped, undefined, run.stopped);
  const result = run.result as Record<string, unknown>;
  assert.deepEqual(
    [result.status, result.branch, result.base, result.head, result.commits],
    ["completed", "", "", "", []],
  );
  const gitChecks = [...run.journal.keys()].filter((key) => /-(tip|base)$/.test(key));
  assert.deepEqual(gitChecks, []);
});

test("in a folder outside Git every role is told there is no Git, and the reviewer and the reporter get the writer's files", () => {
  const run = start(folderRun, [], { extras: folder });
  const briefOf = (name: string) =>
    String(run.calls.find((call) => call.name === name)?.options.brief);
  assert.match(briefOf("n-interview-1"), /with no branch and no commit/);
  assert.match(briefOf("n-implement-1"), /Do not create a repository, a branch or a commit/);
  assert.doesNotMatch(briefOf("n-implement-1"), /Work only on the git branch/);
  assert.doesNotMatch(briefOf("n-review-1"), /git diff/);
  assert.doesNotMatch(briefOf("n-test-1-ux"), /Test exactly the head commit/);
  assert.doesNotMatch(briefOf("n-report-1"), /Report the head commit/);
  for (const name of ["n-review-1", "n-report-1"])
    assert.match(
      briefOf(name),
      /## What the implementer reports changing\n\nCreated hello\.txt/,
      name,
    );
  const told = run.calls.filter((call) => call.name !== "n-interview-1");
  assert.equal(told.length, 7);
  for (const call of told)
    assert.match(String(call.options.brief), /The project folder is not under Git/, call.name);
});

test("a correction round outside Git keeps every change the writer named and compares no head", () => {
  const bug = { id: "BUG-1", title: "t", reproduction: "r", evidence: "e" };
  const failing = { head: "none", passedCoverage: true, summary: "one defect", bugs: [bug] };
  const script = {
    ...folderRun,
    "n-test-1-functional": failing,
    "n-validate-1": {
      head: "anything",
      decisions: [{ id: "functional:BUG-1", verdict: "valid", rationale: "real" }],
    },
    "n-plan-2": { plan: "Fix it" },
    "n-implement-2": { head: "none", branch: "none", summary: "Fixed bye.txt" },
    "n-review-2": { head: "none", findings: [] },
    "n-test-2-functional": fullRun["n-test-1-functional"],
    "n-test-2-ux": fullRun["n-test-1-ux"],
    "n-test-2-regression": fullRun["n-test-1-regression"],
  };
  const run = start(script, [], { extras: folder });
  assert.equal(run.stopped, undefined, run.stopped);
  assert.equal((run.result as { fixes: number }).fixes, 1);
  const second = String(run.calls.find((call) => call.name === "n-review-2")?.options.brief);
  assert.match(second, /Created hello\.txt\n\nFixed bye\.txt/);
  const briefs = run.calls.map((call) => String(call.options.brief)).join("\n");
  assert.doesNotMatch(briefs, /change-1/);
});

test("a failed writer outside Git pauses and stops without naming a branch or a head", () => {
  const script = { ...folderRun, "n-implement-1": new Error("tool crashed") };
  const run = start(script, [stop], { extras: folder });
  assert.match(String(run.stopped), /implementer failed: tool crashed\.$/);
  const choices = run.asks.at(-1)?.options.choices as { description: string }[];
  assert.equal(choices[1].description, "End this run and keep the files as they are");
});

test("a Git repository whose commit cannot be read stops instead of running as a folder", () => {
  for (const extras of [{ base: "" }, { base: "", repository: true }]) {
    const run = start(fullRun, [], { extras });
    assert.match(String(run.stopped), /no commit to start from/);
    assert.equal(run.calls.length, 0);
  }
  const named = start(fullRun, [], { payload: { baseRef: "main" }, extras: folder });
  assert.match(String(named.stopped), /no commit to start from/);
});

test("a folder counts as a repository when it or a parent holds .git", () => {
  const root = mkdtempSync(join(tmpdir(), "orchestra-plain-"));
  assert.equal(insideRepository(root), false);
  assert.equal(resolveCommit(root, "HEAD"), "");
  mkdirSync(join(root, ".git"));
  mkdirSync(join(root, "deep", "er"), { recursive: true });
  assert.equal(insideRepository(join(root, "deep", "er")), true);
});

test("the reporter receives exactly the reports its node is wired to", () => {
  const run = start(fullRun, []);
  const brief = String(run.calls.find((call) => call.name === "n-report-1")?.options.brief);
  assert.match(brief, /## validate · bugs/);
  assert.doesNotMatch(brief, /## test · test/);
});

test("the analyst is told to leave approval wording out of its draft", () => {
  const script = { ...fullRun, "n-interview-1": { requirements: "A1", openQuestions: [] } };
  const run = start(script, [], { payload: { requirements: "" } });
  const brief = String(run.calls.find((call) => call.name === "n-interview-1")?.options.brief);
  assert.match(brief, /Leave out any status, approval or revision line/);
});

test("a request whose hash does not match is refused before any agent runs", () => {
  const run = start(fullRun, [], { payload: { requestSha256: "0".repeat(64) } });
  assert.equal(run.calls.length, 0);
  assert.match(String(run.stopped), /does not match its hash/);
});

test("a request larger than 128 KiB is refused before any agent runs", () => {
  const run = start(fullRun, [], { payload: { request: "x".repeat(128 * 1024 + 1) } });
  assert.equal(run.calls.length, 0);
  assert.match(String(run.stopped), /larger than 128 KiB/);
});

test("a request folder that is a link is refused before any agent runs", () => {
  const folder = mkdtempSync(join(tmpdir(), "orchestra-requests-link-"));
  const real = join(folder, "real");
  mkdirSync(real);
  writeFileSync(join(real, "t1.json"), JSON.stringify({ project: folder, request: "x" }));
  const linked = join(folder, "linked");
  try {
    symlinkSync(real, linked, "dir");
  } catch {
    return;
  }
  const read = requestReader(linked);
  assert.throws(() => read("t1"), /redirected location/);
});

test("a per-agent model from the request launches that agent, testers included", () => {
  const gpt = { instanceId: "codex", model: "gpt-6.2-sol" };
  const gemini = { instanceId: "antigravity", model: "gemini-4-hydrogen" };
  const run = start(fullRun, [], {
    payload: { models: { "role:analyst": gpt, "role:functional": gemini } },
    extras: { tip: (value: string) => (value ? value : head) },
  });
  assert.equal(run.stopped, undefined, run.stopped);
  const model = (name: string) => run.calls.find((call) => call.name === name)?.options["model"];
  assert.deepEqual(model("n-interview-1"), gpt);
  assert.deepEqual(model("n-test-1-functional"), gemini);
  assert.equal(model("n-plan-1"), undefined);
  assert.equal(model("n-test-1-ux"), undefined);
  assert.equal(
    run.calls.every((call) => !("instanceId" in call.options)),
    true,
  );
});

test("a continued thread never carries a model, and a chosen model still falls back on capacity", () => {
  const gpt = { instanceId: "codex", model: "gpt-6.2-sol" };
  const revise = { value: { choice: "revise", reason: "formal", answeredBySession: "session-1" } };
  const script = {
    ...fullRun,
    "n-interview-1": { requirements: "R1 greet", openQuestions: ["tone?"] },
    "n-interview-2": { requirements: "R1 greet, formal", openQuestions: [] },
  };
  const run = start(script, [revise], {
    payload: { models: { "role:analyst": gpt } },
    extras: { tip: (value: string) => (value ? value : head) },
  });
  assert.equal(run.stopped, undefined, run.stopped);
  const second = run.calls.find((call) => call.name === "n-interview-2");
  assert.ok(second && "thread" in second.options, "the revision continues the analyst's thread");
  assert.equal(
    run.calls.some((call) => "thread" in call.options && "model" in call.options),
    false,
  );
});

test("a chosen model that hits a rate limit falls back to the role's next bound slot", () => {
  const gpt = { instanceId: "codex", model: "gpt-6.2-sol" };
  const glm = { instanceId: "acpRegistry_glm_agent", model: "glm-5.4" };
  const run = start(
    {
      ...fullRun,
      "n-plan-1": new Error("429 rate limit"),
      "n-plan-1-alt1": { plan: "Add a greeting" },
    },
    [],
    {
      payload: { models: { "role:planner": gpt, alternate: glm } },
      extras: { tip: (value: string) => (value ? value : head) },
    },
  );
  assert.equal(run.stopped, undefined, run.stopped);
  const model = (name: string) => run.calls.find((call) => call.name === name)?.options["model"];
  assert.deepEqual(model("n-plan-1"), gpt);
  assert.deepEqual(model("n-plan-1-alt1"), glm);
});
