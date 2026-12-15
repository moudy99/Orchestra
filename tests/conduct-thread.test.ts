import assert from "node:assert/strict";
import test from "node:test";
import {
  answer,
  start,
  submit,
  type ConductPorts,
  type Instruction,
  type Journal,
  type Reply,
  type ThreadView,
} from "../src/adapters/conductor/conduct.ts";
import {
  describeShape,
  extractJson,
  shapeMismatch,
  shapes,
} from "../src/adapters/conductor/shape.ts";
import type { Shape } from "../src/adapters/conductor/shape.ts";
import { digest } from "../src/adapters/t3/kinds/common.ts";
import { payload, stored } from "./support/orchestra.ts";
import { edit } from "./support/workflows.ts";

const head = "c".repeat(40);
const branch = "orchestra/" + digest("t1").slice(0, 12);
const fullRun: Record<string, unknown> = {
  "n-interview-1": { requirements: "R1 greet", openQuestions: [] },
  "n-plan-1": { plan: "Add a greeting" },
  "n-implement-1": { head, branch, summary: "Added a greeting" },
  "n-review-1": { head, findings: [] },
  "n-test-1-functional": { head, passedCoverage: true, summary: "ok", bugs: [] },
  "n-test-1-ux": { head, passedCoverage: true, summary: "n/a", bugs: [] },
  "n-test-1-regression": { head, passedCoverage: true, summary: "ok", bugs: [] },
  "n-report-1": { head, report: "Done." },
};

const picked = { "role:analyst": { instanceId: "codex", model: "gpt-6.2-sol" } };

type Setup = Readonly<{
  payload?: Record<string, unknown>;
  library?: unknown;
  state?: () => string;
  mode?: string;
}>;

function bench(setup: Setup = {}) {
  const files = new Map<string, string>();
  const tasks = new Map<string, string>();
  const threads = new Map<string, ThreadView>();
  threads.set("main", {
    status: "running",
    providerInstanceId: "claudeAgent",
    model: "claude-opus-5-5",
    runtimeMode: setup.mode ?? "approval-required",
    parentThreadId: null,
    relationship: null,
    task: "",
    text: "",
  });
  const clock = { at: 0 };
  const written = { head: "" };
  const ports: ConductPorts = {
    host: {
      read: () => payload({ threadId: "main", ...setup.payload }),
      library: () => ("library" in setup ? setup.library : stored()) as never,
      commit: (_root, ref) => (ref.startsWith("refs/heads/") ? written.head || "b0" : "b0"),
      contains: () => true,
      ...(setup.state ? { state: setup.state } : {}),
      now: () => (clock.at += 1000),
    },
    load: (ticket) => {
      const text = files.get(ticket);
      return text === undefined ? undefined : (JSON.parse(text) as Journal);
    },
    save: (journal) => void files.set(journal.ticket, JSON.stringify(journal)),
    writeTask: (ticket, step, text) => {
      const path = "/runs/" + ticket + "/" + step + ".md";
      tasks.set(path, text);
      return path;
    },
    thread: (id) => threads.get(id),
  };
  const agent = (id: string, step: Extract<Instruction, { do: "delegate" }>, text: string) => {
    threads.set(id, {
      status: "completed",
      providerInstanceId: step.target?.providerInstanceId ?? null,
      model: step.target?.model ?? null,
      runtimeMode: null,
      parentThreadId: "main",
      relationship: "subagent",
      task: step.task,
      text,
    });
    const reported = extractJson(text) as { head?: string } | undefined;
    if (step.step.startsWith("n-implement-") && reported?.head) written.head = reported.head;
  };
  return { ports, tasks, threads, files, agent };
}

function waiting(reply: Reply) {
  assert.equal(reply.ok, true, JSON.stringify(reply));
  assert.ok(reply.ok && reply.state === "waiting", JSON.stringify(reply));
  return reply.next;
}

function alreadyRunning(reply: Reply) {
  assert.ok(reply.ok && reply.state === "waiting", JSON.stringify(reply));
  return reply.running.map((item) => item.step);
}

function drive(
  made: ReturnType<typeof bench>,
  script: Record<string, unknown>,
  answers: { choice: string; reason?: string }[],
  until = "",
) {
  const seen: Instruction[] = [];
  let reply = start(made.ports, "t1");
  for (let turn = 0; turn < 60 && reply.ok && reply.state === "waiting"; turn++) {
    const [step] = [...reply.next, ...reply.running];
    if (step.step === until) break;
    seen.push(...reply.next);
    if (step.do === "ask") {
      const given = answers.shift();
      assert.ok(given, "Unexpected question " + step.title);
      reply = answer(made.ports, "t1", step.step, given);
      continue;
    }
    assert.ok(step.step in script, "Unexpected agent " + step.step);
    made.agent("th-" + step.step, step, JSON.stringify(script[step.step]));
    reply = submit(made.ports, "t1", step.step, { thread: "th-" + step.step });
  }
  return { reply, seen };
}

test("the Full Team runs from the thread: each agent is one instruction, in route order", () => {
  const made = bench();
  const { reply, seen } = drive(made, fullRun, [{ choice: "approve" }]);
  assert.ok(reply.ok && reply.state === "completed", JSON.stringify(reply));
  const result = reply.result as { status: string; head: string; report: string };
  assert.deepEqual([result.status, result.head, result.report], ["completed", head, "Done."]);
  assert.equal(reply.title, "Orchestra · Full Team · Add a greeting t1");
  const steps = seen.map((item) => item.step);
  assert.deepEqual(steps.slice(0, 2), ["n-interview-1", steps[1]]);
  assert.match(steps[1], /^n-confirm-1-/);
  assert.deepEqual(steps.slice(2, 5), ["n-plan-1", "n-implement-1", "n-review-1"]);
});

test("a delegate instruction names the model, the mode and a task file with the result shape", () => {
  const made = bench({ payload: { runtimeMode: "auto", models: picked } });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  assert.equal(first.title, "Requirements Analyst · interview");
  assert.equal(first.runtimeMode, "auto");
  assert.deepEqual(first.target, { providerInstanceId: "codex", model: "gpt-6.2-sol" });
  const path = /Read the file (\S+) completely/.exec(first.task)?.[1] ?? "";
  const text = made.tasks.get(path) ?? "";
  assert.match(text, /# Your task/);
  assert.match(text, /## How to finish/);
  assert.match(text, /never require the change to stay uncommitted/);
  assert.match(text, /"requirements": "<text>",/);
  assert.match(text, /"openQuestions": \[ "<text>", \.\.\. \],/);
});

test("parallel testers are issued together and the run waits for all of them", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [{ choice: "approve" }], "n-test-1-functional");
  const all = waiting(reply);
  assert.deepEqual(
    all.map((item) => item.step),
    ["n-test-1-functional", "n-test-1-regression", "n-test-1-ux"],
  );
  assert.ok(all[2].do === "delegate");
  made.agent("ux", all[2], JSON.stringify(fullRun["n-test-1-ux"]));
  const after = submit(made.ports, "t1", "n-test-1-ux", { thread: "ux" });
  assert.deepEqual(waiting(after), []);
  assert.deepEqual(alreadyRunning(after), ["n-test-1-functional", "n-test-1-regression"]);
  const resumed = start(made.ports, "t1");
  assert.deepEqual(waiting(resumed), []);
  assert.deepEqual(alreadyRunning(resumed), ["n-test-1-functional", "n-test-1-regression"]);
});

test("every command reloads the journal, and starting again resumes instead of restarting", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  const again = waiting(start(made.ports, "t1"));
  assert.match(again[0].step, /^n-confirm-1-/);
  const journal = JSON.parse(made.files.get("t1") ?? "{}") as Journal;
  assert.ok(journal.entries.some((entry) => entry.name === "n-interview-1"));
  assert.equal(typeof journal.issued["n-interview-1"].at, "number");
  assert.equal(journal.parent, "main");
});

test("a thread in auto or full-access approves a follow-thread scope without asking", () => {
  const relaxed = edit(stored().document, (draft) => {
    draft.policy.approval = "follow-thread";
  });
  const made = bench({ mode: "full-access", library: stored(relaxed) });
  const { reply, seen } = drive(made, fullRun, []);
  assert.ok(reply.ok && reply.state === "completed", JSON.stringify(reply));
  assert.equal(
    seen.some((item) => item.do === "ask"),
    false,
  );
  const strict = bench({ payload: { runtimeMode: "full-access" }, library: stored(relaxed) });
  const { seen: asked } = drive(strict, fullRun, [{ choice: "approve" }]);
  assert.equal(asked.filter((item) => item.do === "ask").length, 1);
});

test("a scope question already asked is not approved by a later change of the thread's mode", () => {
  const relaxed = edit(stored().document, (draft) => {
    draft.policy.approval = "follow-thread";
  });
  const made = bench({ library: stored(relaxed) });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [ask] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  assert.ok(ask.do === "ask");
  const main = made.threads.get("main");
  assert.ok(main);
  made.threads.set("main", { ...main, runtimeMode: "full-access" });
  const stopped = answer(made.ports, "t1", ask.step, { choice: "stop" });
  assert.ok(stopped.ok && stopped.state === "stopped", JSON.stringify(stopped));
});

test("the scope question carries the requirements and refuses a bad answer", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [ask] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  assert.ok(ask.do === "ask");
  assert.match(ask.title, /^Approve Orchestra requirements/);
  assert.equal(ask.body, "R1 greet");
  assert.deepEqual(
    ask.choices.map((choice) => choice.value),
    ["approve", "revise", "stop"],
  );
  const bad = answer(made.ports, "t1", ask.step, { choice: "maybe" });
  assert.deepEqual([bad.ok, !bad.ok && bad.reason], [false, "bad-choice"]);
  const silent = answer(made.ports, "t1", ask.step, { choice: "revise", reason: " " });
  assert.equal(!silent.ok && silent.reason, "reason-needed");
  const early = answer(made.ports, "t1", "n-plan-1", { choice: "approve" });
  assert.equal(!early.ok && early.reason, "not-pending");
  const stopped = answer(made.ports, "t1", ask.step, { choice: "stop" });
  assert.ok(stopped.ok && stopped.state === "stopped");
  assert.match(stopped.reason, /stopped by the user/);
});

test("a result is accepted only from this thread's own subagent on the step's model", () => {
  const made = bench({ payload: { models: picked } });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const good = JSON.stringify(fullRun["n-interview-1"]);
  const refusal = (view: Partial<ThreadView>) => {
    made.agent("x", first, good);
    made.threads.set("x", { ...(made.threads.get("x") as ThreadView), ...view });
    const reply = submit(made.ports, "t1", "n-interview-1", { thread: "x" });
    return reply.ok ? "accepted" : reply.reason;
  };
  assert.equal(refusal({ relationship: null }), "not-a-subagent");
  assert.equal(refusal({ parentThreadId: "other" }), "not-this-threads-agent");
  assert.equal(refusal({ model: "something-else" }), "wrong-model");
  assert.equal(refusal({ task: "Read the file of another step" }), "wrong-task");
  assert.equal(refusal({ status: "paused-somehow" }), "unknown-state");
  assert.equal(refusal({ status: "running" }), "not-finished");
  const missing = submit(made.ports, "t1", "n-interview-1", { thread: "nope" });
  assert.equal(!missing.ok && missing.reason, "unknown-thread");
  assert.equal(refusal({}), "accepted");
  const [ask] = waiting(start(made.ports, "t1"));
  waiting(answer(made.ports, "t1", ask.step, { choice: "approve" }));
  const reused = submit(made.ports, "t1", "n-plan-1", { thread: "x" });
  assert.equal(!reused.ok && reused.reason, "thread-used");
});

test("a reply without the required JSON pauses the run with Retry or Stop", () => {
  for (const text of ["I drafted the requirements.", '{"requirements": 5, "openQuestions": []}']) {
    const made = bench();
    const [first] = waiting(start(made.ports, "t1"));
    assert.ok(first.do === "delegate");
    made.agent("a1", first, text);
    const [paused] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
    assert.ok(paused.do === "ask");
    assert.match(paused.title, /^Paused at interview: analyst failed: the agent/);
    const retryChoice = paused.choices.find((choice) => choice.value === "retry");
    assert.equal(retryChoice?.description, "Run this step again");
    const [retry] = waiting(answer(made.ports, "t1", paused.step, { choice: "retry" }));
    assert.equal(retry.step, "n-interview-1-try2");
  }
});

test("an agent the thread reports as failed pauses the run", () => {
  const made = bench();
  waiting(start(made.ports, "t1"));
  const [paused] = waiting(
    submit(made.ports, "t1", "n-interview-1", { failed: "the provider refused the turn" }),
  );
  assert.ok(paused.do === "ask");
  assert.match(paused.title, /the provider refused the turn/);
});

test("a read-only agent that changes the folder still pauses the run", () => {
  const states = ["s1", "s2"];
  const made = bench({ state: () => states.shift() ?? "s2" });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [paused] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  assert.ok(paused.do === "ask");
  assert.match(paused.title, /may only read, but the project folder changed/);
});

test("a ticket that is not a plain name is refused before any file is touched", () => {
  const made = bench();
  const reply = start(made.ports, "..\\evil");
  assert.equal(!reply.ok && reply.reason, "bad-ticket");
  assert.equal(made.files.size, 0);
});

test("the result shape is described for the agent and checked on the way back", () => {
  const shape = shapes.Struct({
    head: shapes.optional(shapes.String),
    outcome: shapes.Literals(["done", "fix"]),
    findings: shapes.Array(shapes.Struct({ id: shapes.String, score: shapes.Number })),
  }) as Shape;
  const text = describeShape(shape);
  assert.match(text, /"head": "<text>", {3}\(optional, may be left out\)/);
  assert.match(text, /"outcome": "done" \| "fix",/);
  assert.equal(shapeMismatch(shape, { outcome: "done", findings: [] }), null);
  assert.equal(
    shapeMismatch(shape, { outcome: "done", findings: [{ id: "a", score: "9" }] }),
    "result.findings[0].score must be a number",
  );
  assert.equal(shapeMismatch(shape, { outcome: "later", findings: [] })?.includes("one of"), true);
  assert.deepEqual(extractJson('Here it is:\n```json\n{"a":{"b":1}}\n```\nThanks'), {
    a: { b: 1 },
  });
  assert.equal(extractJson("no json here"), undefined);
});

test("a run started from a new thread pins the first agent's parent and refuses any other", () => {
  const made = bench({ payload: { threadId: "new" } });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [ask] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  const [plan] = waiting(answer(made.ports, "t1", ask.step, { choice: "approve" }));
  assert.ok(plan.do === "delegate");
  made.agent("a2", plan, JSON.stringify(fullRun["n-plan-1"]));
  made.threads.set("a2", { ...(made.threads.get("a2") as ThreadView), parentThreadId: "other" });
  const reply = submit(made.ports, "t1", "n-plan-1", { thread: "a2" });
  assert.equal(!reply.ok && reply.reason, "not-this-threads-agent");
});

test("the threads of two parallel agents cannot be swapped between their steps", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [{ choice: "approve" }], "n-test-1-functional");
  const [functional, regression] = waiting(reply);
  assert.ok(functional.do === "delegate" && regression.do === "delegate");
  made.agent("f", functional, JSON.stringify(fullRun["n-test-1-functional"]));
  const swapped = submit(made.ports, "t1", regression.step, { thread: "f" });
  assert.equal(!swapped.ok && swapped.reason, "wrong-task");
});

test("a tester that fails pauses the run instead of ending it", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [{ choice: "approve" }], "n-test-1-functional");
  const testers = waiting(reply);
  let last = submit(made.ports, "t1", "n-test-1-functional", { failed: "provider refused" });
  for (const tester of testers.slice(1)) {
    assert.ok(tester.do === "delegate");
    made.agent("th-" + tester.step, tester, JSON.stringify(fullRun[tester.step]));
    last = submit(made.ports, "t1", tester.step, { thread: "th-" + tester.step });
  }
  const [paused] = waiting(last);
  assert.ok(paused.do === "ask");
  assert.match(paused.title, /^Paused at test: functional failed: provider refused/);
  const again = waiting(answer(made.ports, "t1", paused.step, { choice: "retry" }));
  assert.equal(again.length, 3);
  assert.equal(again[0].step, "n-test-1-try2-functional");
});

test("a reason is kept only where the choice asks for one", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [ask] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  const [plan] = waiting(
    answer(made.ports, "t1", ask.step, { choice: "approve", reason: "thread-mode:auto" }),
  );
  assert.equal(plan.step, "n-plan-1");
});

test("the JSON is found after prose with braces, and the last object wins", () => {
  assert.deepEqual(extractJson('I ran function f() { return 1 } and got:\n{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('Earlier: {"a":1}\nFinal: {"a":2}'), { a: 2 });
  assert.equal(extractJson("{ not json }"), undefined);
});
