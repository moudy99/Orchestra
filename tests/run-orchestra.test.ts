import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { workflowName } from "../src/adapters/t3/orchestra.ts";
import { readOnlyModes } from "../src/adapters/t3/kinds/mode.ts";
import { requestReader } from "../src/adapters/t3/requests.ts";
import { start, stored } from "./support/orchestra.ts";
import { edit, starter } from "./support/workflows.ts";

const approved = (reason?: string) => ({
  value: { choice: "approve", reason, answeredBySession: "session-1" },
});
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
  const run = start(fullRun, [approved()], {
    extras: { tip: (value: string) => (value ? value : head) },
  });
  assert.equal(run.stopped, undefined, run.stopped);
  const result = run.result as { status: string; head: string; commits: string[] };
  assert.equal(result.status, "completed");
  assert.equal(result.head, head);
  assert.deepEqual(result.commits, [head]);
});

test("the run is titled, tagged and linked to its thread", () => {
  const run = start(fullRun, [approved()], { payload: { threadId: "th-1" } });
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
  const run = start(script, [approved(), { value: { choice: "stop" }, answeredBySession: "s" }]);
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
  const run = start(script, [approved(), { value: { choice: "stop" }, answeredBySession: "s" }]);
  assert.match(String(run.stopped), /no new commit/);
});

test("an approval without an app answer is held, not accepted", () => {
  const run = start({ "n-interview-1": { requirements: "R1 greet", openQuestions: [] } }, [
    { value: { choice: "approve" } },
    { value: { choice: "stop" }, answeredBySession: "s" },
  ]);
  assert.match(String(run.stopped), /approval must be given by the user/);
});

test("read-only agents fail safe to approval-required when the thread mode is unknown", () => {
  assert.deepEqual(readOnlyModes, {});
  const run = start(fullRun, [approved()]);
  const reader = run.calls.find((call) => call.name.startsWith("n-review-1"));
  assert.ok(reader);
  assert.equal(reader.options.runtimeMode, "approval-required");
  const writer = run.calls.find((call) => call.name.startsWith("n-implement-1"));
  assert.equal("runtimeMode" in (writer?.options ?? {}), false);
});

test("read-only agents follow the thread mode, and a strict thread stays strict", () => {
  for (const mode of ["full-access", "approval-required"]) {
    const run = start(fullRun, [approved()], { payload: { runtimeMode: mode } });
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
  const run = start(fullRun, [approved()], { extras: { state: () => "same" } });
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

test("a request claiming full access still gets a scope question", () => {
  for (const library of [stored(), followed()]) {
    const run = start(fullRun, [approved()], {
      library,
      payload: { runtimeMode: "full-access" },
    });
    assert.equal(run.asks.length, 1);
    assert.equal(run.asks[0].options.kind, "scope");
    assert.equal((run.result as { status: string }).status, "completed");
  }
});

test("a thread-mode approval is refused under the always policy", () => {
  const marked = {
    value: { choice: "approve", answeredBySession: "session-1", threadMode: "full-access" },
  };
  const run = start(fullRun, [marked, stop]);
  assert.match(String(run.stopped), /thread-mode approval is refused under the always policy/);
});

test("a thread-mode approval is accepted under follow-thread and recorded", () => {
  const marked = {
    value: { choice: "approve", answeredBySession: "session-1", threadMode: "auto" },
  };
  const run = start(fullRun, [marked], { library: followed() });
  assert.equal(run.stopped, undefined, run.stopped);
  assert.equal((run.result as { status: string }).status, "completed");
});

test("follow-thread still asks when the thread does not run full access", () => {
  const run = start(fullRun, [approved()], {
    library: followed(),
    payload: { runtimeMode: "approval-required" },
  });
  assert.equal(run.asks.length, 1);
  assert.equal((run.result as { status: string }).status, "completed");
});

test("follow-thread still asks while open questions remain", () => {
  const script = {
    ...fullRun,
    "n-interview-1": { requirements: "R1 greet", openQuestions: ["Who greets whom?"] },
  };
  const run = start(script, [approved(), stop], {
    library: followed(),
    payload: { runtimeMode: "full-access" },
  });
  assert.equal(run.asks[0].name.startsWith("n-confirm-1-"), true);
  const data = run.asks[0].options.data as { openQuestions: string[] };
  assert.deepEqual(data.openQuestions, ["Who greets whom?"]);
  assert.match(String(run.stopped), /open questions must be answered/);
});

test("always asks even when the thread runs full access", () => {
  const run = start(fullRun, [approved()], { payload: { runtimeMode: "full-access" } });
  assert.equal(run.asks.length, 1);
});

test("requirements supplied with the request skip the analyst entirely", () => {
  const script = { ...fullRun };
  delete (script as Record<string, unknown>)["n-interview-1"];
  const run = start(script, [approved()], { payload: { requirements: "R1 greet" } });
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
  const run = start(script, [
    approved(),
    { value: { choice: "invalid", answeredBySession: "session-1" } },
  ]);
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
  const run = start(script, [approved(), stop]);
  assert.match(String(run.stopped), /duplicate bug IDs from functional/);
});

test("a failed analyst pauses the run instead of trying another model", () => {
  const script = { "n-interview-1": new Error("provider refused") };
  const run = start(script, [approved(), stop]);
  assert.match(String(run.stopped), /analyst failed: provider refused/);
  assert.equal(run.calls.filter((call) => call.name.includes("alt")).length, 0);
});

test("every later role is told the user approved this requirements text", () => {
  const run = start(fullRun, [approved()]);
  for (const name of ["n-plan-1", "n-implement-1", "n-review-1", "n-report-1"]) {
    const brief = String(run.calls.find((call) => call.name === name)?.options.brief);
    assert.match(brief, /The user approved this requirements text .*approval [0-9a-f]{8}/);
  }
});

test("a run replays from any point of its journal without repeating recorded work", () => {
  const first = start(fullRun, [approved()]);
  const recorded = [...first.journal];
  assert.ok(recorded.length > first.calls.length);
  for (let kept = 0; kept <= recorded.length; kept++) {
    const journal = new Map(recorded.slice(0, kept));
    const answered = [...journal.keys()].some((name) => name.startsWith("n-confirm-"))
      ? []
      : [approved()];
    const again = start(fullRun, answered, { extras: { journal } });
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
  const run = start(script, [approved(), stop]);
  assert.match(String(run.stopped), /implementer failed: tool crashed\. Branch orchestra\/run-1\./);
});

test("a base ref puts the writer and every tester in a worktree of the run branch", () => {
  const run = start(fullRun, [approved()], { payload: { baseRef: "main" } });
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

test("the reporter receives exactly the reports its node is wired to", () => {
  const run = start(fullRun, [approved()]);
  const brief = String(run.calls.find((call) => call.name === "n-report-1")?.options.brief);
  assert.match(brief, /## validate · bugs/);
  assert.doesNotMatch(brief, /## test · test/);
});

test("the analyst is told to leave approval wording out of its draft", () => {
  const script = { ...fullRun, "n-interview-1": { requirements: "A1", openQuestions: [] } };
  const run = start(script, [approved()], { payload: { requirements: "" } });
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

test("the app's thread-mode reason is the mark the interface can send", () => {
  const reason = (text: string) => ({
    value: { choice: "approve", answeredBySession: "session-1", reason: text },
  });
  const accepted = start(fullRun, [reason("thread-mode:full-access")], { library: followed() });
  assert.equal((accepted.result as { status: string }).status, "completed");
  const always = start(fullRun, [reason("thread-mode:auto"), stop]);
  assert.match(String(always.stopped), /refused under the always policy/);
  const wrong = start(fullRun, [reason("thread-mode:approval-required"), stop], {
    library: followed(),
  });
  assert.match(String(wrong.stopped), /must name auto or full-access/);
});

test("a thread-mode mark that is not auto or full-access is held", () => {
  const marked = {
    value: { choice: "approve", answeredBySession: "session-1", threadMode: "auto-accept-edits" },
  };
  const run = start(fullRun, [marked, stop], { library: followed() });
  assert.match(String(run.stopped), /must name auto or full-access/);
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
  const run = start(fullRun, [approved()], {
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
  const run = start(script, [revise, approved()], {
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
    [approved()],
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
