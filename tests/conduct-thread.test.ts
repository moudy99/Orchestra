import assert from "node:assert/strict";
import test from "node:test";
import {
  answer,
  bind,
  resume,
  stoppedWithThread,
  start,
  stop,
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
import { indexOf, isRunView, type RunView } from "../src/adapters/conductor/view.ts";
import { digest } from "../src/adapters/t3/kinds/common.ts";
import { payload, stored } from "./support/orchestra.ts";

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
  folder?: boolean;
}>;

function bench(setup: Setup = {}) {
  const files = new Map<string, string>();
  const tasks = new Map<string, string>();
  const threads = new Map<string, ThreadView>();
  threads.set("main", {
    status: "running",
    providerInstanceId: "claudeAgent",
    model: "claude-opus-5-5",
    parentThreadId: null,
    relationship: null,
    task: "",
    text: "",
  });
  const clock = { at: 0 };
  const views: RunView[] = [];
  const written = { head: "" };
  const ports: ConductPorts = {
    host: {
      read: () => payload({ threadId: "main", ...setup.payload }),
      library: () => ("library" in setup ? setup.library : stored()) as never,
      commit: (_root, ref) => {
        if (setup.folder) return "";
        return ref.startsWith("refs/heads/") ? written.head || "b0" : "b0";
      },
      contains: () => true,
      repository: () => !setup.folder,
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
    publish: (view) => void views.push(view),
  };
  const agent = (id: string, step: Extract<Instruction, { do: "delegate" }>, text: string) => {
    threads.set(id, {
      status: "completed",
      providerInstanceId: step.target?.providerInstanceId ?? null,
      model: step.target?.model ?? null,
      parentThreadId: "main",
      relationship: "subagent",
      task: step.task,
      text,
    });
    const reported = extractJson(text) as { head?: string } | undefined;
    if (step.step.startsWith("n-implement-") && reported?.head) written.head = reported.head;
  };
  return { ports, tasks, threads, files, agent, views, clock };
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
  const { reply, seen } = drive(made, fullRun, []);
  assert.ok(reply.ok && reply.state === "completed", JSON.stringify(reply));
  const result = reply.result as { status: string; head: string; report: string };
  assert.deepEqual([result.status, result.head, result.report], ["completed", head, "Done."]);
  assert.equal(reply.title, "Orchestra · Full Team · Add a greeting t1");
  assert.deepEqual(
    seen.slice(0, 4).map((item) => item.step),
    ["n-interview-1", "n-plan-1", "n-implement-1", "n-review-1"],
  );
  assert.equal(
    seen.some((item) => item.do === "ask"),
    false,
  );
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

test("discovery survives questions and reaches planning once alongside one approved scope", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const discovery = "src/greet.ts greet(name) calls formatName. tests/greet.ts checks blank names.";
  const draft = { requirements: "R1 greet", openQuestions: ["Who?"], discovery };
  made.agent("a", first, JSON.stringify(draft));
  const [ask] = waiting(submit(made.ports, "t1", first.step, { thread: "a" }));
  assert.ok(ask.do === "ask");
  assert.doesNotMatch(ask.body, /src\/greet/);
  const [again] = waiting(
    answer(made.ports, "t1", ask.step, { choice: "revise", reason: "Everyone" }),
  );
  assert.ok(again.do === "delegate");
  const task = (step: string) => made.tasks.get("/runs/t1/" + step + ".md") ?? "";
  assert.ok(task(again.step).includes(discovery));
  const requirements = "Everyone " + "acceptance criterion ".repeat(500);
  made.agent("b", again, JSON.stringify({ requirements, openQuestions: [] }));
  const [plan] = waiting(submit(made.ports, "t1", again.step, { thread: "b" }));
  assert.ok(plan.do === "delegate");
  const brief = task(plan.step);
  assert.equal(brief.split(discovery).length, 2);
  assert.equal(brief.split(requirements.trim()).length, 2);
  assert.doesNotMatch(brief, /Read the code first|verify against the current files/);
  for (const handoff of [task(again.step), brief]) {
    assert.match(handoff, /Do not reopen files or repeat searches/);
  }
  assert.match(brief, /b0/);
  made.agent("p", plan, JSON.stringify({ plan: "Modify greet(name) in src/greet.ts" }));
  const [writer] = waiting(submit(made.ports, "t1", plan.step, { thread: "p" }));
  assert.match(task(writer.step), /Modify greet\(name\)/);
});

test("oversize discovery stays in history and a bounded excerpt goes to planning", () => {
  const made = bench();
  const discovery = "src/a.ts " + "x".repeat(20_000) + "end-of-notes";
  const reports = {
    ...fullRun,
    "n-interview-1": { requirements: "R1", openQuestions: [], discovery },
  };
  drive(made, reports, [], "n-plan-1");
  const brief = made.tasks.get("/runs/t1/n-plan-1.md") ?? "";
  assert.match(brief, /src\/a.ts/);
  assert.doesNotMatch(brief, /end-of-notes/);
  assert.ok(made.files.get("t1")?.includes("end-of-notes"));
});

test("an agent's effort reaches its delegate target with booleans restored", () => {
  const options = [
    { id: "reasoningEffort", value: "high" },
    { id: "fastMode", value: "true" },
  ];
  const models = { "role:analyst": { instanceId: "codex", model: "gpt-6.2-sol", options } };
  const [first] = waiting(start(bench({ payload: { models } }).ports, "t1"));
  assert.ok(first.do === "delegate");
  assert.deepEqual(first.target, {
    providerInstanceId: "codex",
    model: "gpt-6.2-sol",
    options: { reasoningEffort: "high", fastMode: true },
  });
});

test("parallel testers are issued together and the run waits for all of them", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [], "n-test-1-functional");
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
  assert.deepEqual(alreadyRunning(start(made.ports, "t1")), ["n-plan-1"]);
  const journal = JSON.parse(made.files.get("t1") ?? "{}") as Journal;
  assert.ok(journal.entries.some((entry) => entry.name === "n-interview-1"));
  assert.equal(typeof journal.issued["n-interview-1"].at, "number");
  assert.equal(journal.parent, "main");
});

const owner = { thread: "main", project: "/p" };

test("an unknown journal schema cannot be started, resumed or rewritten", () => {
  const made = bench();
  start(made.ports, "t1");
  const saved = JSON.stringify({ ...made.ports.load("t1"), schema: 2 });
  made.files.set("t1", saved);
  for (const reply of [start(made.ports, "t1"), resume(made.ports, "t1", owner)]) {
    assert.ok(!reply.ok && reply.reason === "damaged-run");
    assert.equal(made.files.get("t1"), saved);
  }
});

test("recovery never dispatches a second writer automatically after a changed tip", () => {
  const made = bench();
  const [writer] = waiting(drive(made, fullRun, [], "n-implement-1").reply);
  assert.ok(writer.do === "delegate");
  assert.ok(bind(made.ports, "t1", [{ step: writer.step, thread: "w" }]).ok);
  stop(made.ports, "t1", stoppedWithThread);
  made.agent("w", writer, JSON.stringify(fullRun[writer.step]));
  const changed = { ...made.ports, host: { ...made.ports.host, commit: () => "new-tip" } };
  const [held] = waiting(resume(changed, "t1", owner));
  assert.ok(held.do === "ask");
  assert.deepEqual(
    held.choices.map((choice) => choice.value),
    ["retry", "stop"],
  );
  assert.deepEqual(waiting(resume(changed, "t1", owner)), [held]);
  assert.equal(made.tasks.has("/runs/t1/n-implement-1-try2.md"), false);
  assert.equal(
    waiting(answer(changed, "t1", held.step, { choice: "retry" }))[0].step,
    "n-implement-1-try2",
  );
});

test("idle recovery preserves an answer and a pending question, and never guesses another thread", () => {
  const made = bench();
  assert.equal(resume(made.ports, "missing", owner).ok, false);
  const ask = openQuestion(made);
  assert.deepEqual(waiting(resume(made.ports, "t1", owner)), [ask]);
  const [revision] = waiting(
    answer(made.ports, "t1", ask.step, { choice: "revise", reason: "Use Eva" }),
  );
  assert.ok(revision.do === "delegate");
  const prior = made.views.at(-1)?.checkpoint;
  stop(made.ports, "t1", stoppedWithThread, prior);
  assert.equal(made.views.at(-1)?.state, "paused");
  assert.equal(made.views.at(-1)?.steps.at(-1)?.state, "paused");
  assert.deepEqual(indexOf([made.views.at(-1) as RunView], 1).runs[0].working, []);
  const saved = made.files.get("t1");
  for (const wrong of [
    { ...owner, thread: "elsewhere" },
    { ...owner, project: "/q" },
  ]) {
    assert.equal(resume(made.ports, "t1", wrong).ok, false);
    assert.equal(made.files.get("t1"), saved);
  }
  made.clock.at += 48 * 60 * 60_000;
  const resumed = resume(
    { ...made.ports, writeTask: () => assert.fail("already issued") },
    "t1",
    owner,
  );
  assert.deepEqual(alreadyRunning(resumed), [revision.step]);
  assert.equal(stop(made.ports, "t1", stoppedWithThread, prior).ok, false);
  made.agent("revision", revision, JSON.stringify(fullRun["n-interview-1"]));
  assert.equal(
    waiting(submit(made.ports, "t1", revision.step, { thread: "revision" }))[0].step,
    "n-plan-1",
  );
  assert.match(made.tasks.get("/runs/t1/n-interview-2.md") ?? "", /Use Eva/);
  stop(made.ports, "t1", stoppedWithThread);
  assert.ok(stop(made.ports, "t1").ok);
  assert.equal(resume(made.ports, "t1", owner).ok, false);
});

test("resume reconciles finished, interrupted and still active peers without a second dispatch", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [], "n-test-1-functional");
  const all = waiting(reply);
  const links = all.map((step, i) => {
    assert.ok(step.do === "delegate");
    const thread = "child-" + i;
    made.agent(thread, step, JSON.stringify(fullRun[step.step]));
    return { step: step.step, thread };
  });
  assert.equal(bind(made.ports, "t1", links).ok, true);
  const changeStatus = (id: string, status: string) =>
    made.threads.set(id, { ...(made.threads.get(id) as ThreadView), status });
  changeStatus("child-1", "interrupted");
  changeStatus("child-2", "running");
  stop(made.ports, "t1", stoppedWithThread);
  const recovered = resume(made.ports, "t1", owner);
  assert.ok(recovered.ok && recovered.state === "waiting");
  assert.deepEqual(recovered.next, []);
  assert.deepEqual(
    recovered.running.map((s) => [s.thread, s.interrupted]),
    [
      ["child-1", true],
      ["child-2", undefined],
    ],
  );
  assert.equal(made.views.at(-1)?.steps.find((s) => s.step === all[0].step)?.state, "done");
  assert.equal(bind(made.ports, "t1", [{ step: all[1].step, thread: "other" }]).ok, false);
  changeStatus("child-1", "completed");
  changeStatus("child-2", "completed");
  stop(made.ports, "t1", stoppedWithThread);
  const [report] = waiting(resume(made.ports, "t1", owner));
  assert.equal(report.step, "n-report-1");
  assert.deepEqual(alreadyRunning(resume(made.ports, "t1", owner)), [report.step]);
});

test("an unverified child cannot resume a writer or advance a paused run", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [], "n-implement-1");
  const [writer] = waiting(reply);
  assert.ok(writer.do === "delegate");
  assert.ok(bind(made.ports, "t1", [{ step: writer.step, thread: "w" }]).ok);
  stop(made.ports, "t1", stoppedWithThread);
  const saved = made.files.get("t1");
  assert.equal(resume(made.ports, "t1", owner).ok, false);
  made.agent("w", writer, JSON.stringify(fullRun[writer.step]));
  made.threads.set("w", { ...(made.threads.get("w") as ThreadView), parentThreadId: "other" });
  assert.equal(resume(made.ports, "t1", owner).ok, false);
  assert.equal(made.files.get("t1"), saved);
});

function openQuestion(made: ReturnType<typeof bench>) {
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const draft = { requirements: "R1 greet", openQuestions: ["Who greets whom?"] };
  made.agent("a1", first, JSON.stringify(draft));
  const [ask] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  assert.ok(ask.do === "ask");
  return ask;
}

test("the analyst's open questions reach the user as questions, and the answer goes back", () => {
  const made = bench();
  const ask = openQuestion(made);
  assert.match(ask.title, /^The analyst needs your answers/);
  assert.equal(ask.body, "R1 greet\n\n## Open questions\n\n- Who greets whom?");
  assert.deepEqual(ask.questions, ["Who greets whom?"]);
  assert.deepEqual(
    ask.choices.map((choice) => choice.value),
    ["revise", "stop"],
  );
  const bad = answer(made.ports, "t1", ask.step, { choice: "approve" });
  assert.deepEqual([bad.ok, !bad.ok && bad.reason], [false, "bad-choice"]);
  const silent = answer(made.ports, "t1", ask.step, { choice: "revise", reason: " " });
  assert.equal(!silent.ok && silent.reason, "reason-needed");
  const early = answer(made.ports, "t1", "n-plan-1", { choice: "stop" });
  assert.equal(!early.ok && early.reason, "not-pending");
  const given = { choice: "revise", reason: "Everyone greets the user" };
  const [again] = waiting(answer(made.ports, "t1", ask.step, given));
  assert.ok(again.do === "delegate");
  assert.equal(again.step, "n-interview-2");
  const path = /Read the file (\S+) completely/.exec(again.task)?.[1] ?? "";
  assert.match(made.tasks.get(path) ?? "", /Everyone greets the user/);
});

test("the user can stop instead of answering the analyst's questions", () => {
  const made = bench();
  const stopped = answer(made.ports, "t1", openQuestion(made).step, { choice: "stop" });
  assert.ok(stopped.ok && stopped.state === "stopped");
  assert.match(stopped.reason, /stopped by the user/);
});

test("an ask that is not about open questions carries no questions", () => {
  const made = bench();
  waiting(start(made.ports, "t1"));
  const [paused] = waiting(submit(made.ports, "t1", "n-interview-1", { failed: "refused" }));
  assert.ok(paused.do === "ask");
  assert.equal("questions" in paused, false);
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

test("adjacent readers share one Git snapshot between them and still catch a later edit", () => {
  let reads = 0;
  const made = bench({ state: () => (++reads <= 2 ? "clean" : "changed") });
  const { reply } = drive(made, fullRun, [], "n-plan-1");
  assert.equal(reads, 2);
  const [plan] = waiting(reply);
  assert.ok(plan.do === "delegate");
  made.agent("planner", plan, JSON.stringify(fullRun[plan.step]));
  const [ask] = waiting(submit(made.ports, "t1", plan.step, { thread: "planner" }));
  assert.equal(reads, 3);
  assert.match(ask.title, /project folder changed/);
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

test("a result followed by prose with an empty object is still accepted", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const result = JSON.stringify({ requirements: "R1", openQuestions: [] });
  made.agent("th-1", first, result + "\nI left openQuestions as [] and used {} nowhere.");
  submit(made.ports, "t1", first.step, { thread: "th-1" });
  const journal = JSON.parse(made.files.get("t1") ?? "{}") as Journal;
  const kept = journal.entries.find((entry) => entry.name === first.step)?.value as {
    outcome: string;
    value: unknown;
  };
  assert.deepEqual([kept.outcome, kept.value], ["done", { requirements: "R1", openQuestions: [] }]);
});

test("an earlier object of the right shape is refused when the final answer is broken", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const echoed = JSON.stringify({ requirements: "old", openQuestions: [] });
  made.agent("th-1", first, echoed + '\nFinal: {"requirements": "new", openQuestions: []}');
  submit(made.ports, "t1", first.step, { thread: "th-1" });
  const journal = JSON.parse(made.files.get("t1") ?? "{}") as Journal;
  const kept = journal.entries.find((entry) => entry.name === first.step)?.value as {
    outcome: string;
    reason: string;
  };
  assert.deepEqual(
    [kept.outcome, kept.reason],
    ["failed", "the agent did not end with the required JSON"],
  );
});

test("a run started from a new thread pins the first agent's parent and refuses any other", () => {
  const made = bench({ payload: { threadId: "new" } });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const [plan] = waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  assert.ok(plan.do === "delegate");
  made.agent("a2", plan, JSON.stringify(fullRun["n-plan-1"]));
  made.threads.set("a2", { ...(made.threads.get("a2") as ThreadView), parentThreadId: "other" });
  const reply = submit(made.ports, "t1", "n-plan-1", { thread: "a2" });
  assert.equal(!reply.ok && reply.reason, "not-this-threads-agent");
});

test("the threads of two parallel agents cannot be swapped between their steps", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [], "n-test-1-functional");
  const [functional, regression] = waiting(reply);
  assert.ok(functional.do === "delegate" && regression.do === "delegate");
  made.agent("f", functional, JSON.stringify(fullRun["n-test-1-functional"]));
  const swapped = submit(made.ports, "t1", regression.step, { thread: "f" });
  assert.equal(!swapped.ok && swapped.reason, "wrong-task");
});

test("only the failed tester retries, keeping the verified reports of both peers", () => {
  const made = bench();
  const { reply } = drive(made, fullRun, [], "n-test-1-functional");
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
  assert.equal(again.length, 1);
  assert.equal(again[0].step, "n-test-1-try2-functional");
  assert.ok(again[0].do === "delegate");
  made.agent("replacement", again[0], JSON.stringify(fullRun["n-test-1-functional"]));
  const next = submit(made.ports, "t1", again[0].step, { thread: "replacement" });
  assert.deepEqual(
    waiting(next).map((item) => item.step),
    ["n-report-1"],
  );
});

test("a stale tester retries alone and a journal from before selective retries replays its original batch", () => {
  for (const legacy of [false, true]) {
    const made = bench();
    const { reply } = drive(made, fullRun, [], "n-test-1-functional");
    const testers = waiting(reply);
    if (legacy) {
      const journal = JSON.parse(made.files.get("t1") ?? "") as Journal;
      delete journal.retryMissingTests;
      made.ports.save(journal);
    }
    let next = reply;
    for (const step of testers) {
      assert.ok(step.do === "delegate");
      const result = step.step.endsWith("-ux")
        ? { head: "old", passedCoverage: !legacy, summary: "stale", bugs: [] }
        : fullRun[step.step];
      made.agent(step.step, step, JSON.stringify(result));
      next = submit(made.ports, "t1", step.step, { thread: step.step });
    }
    assert.equal(waiting(next).length, legacy ? 3 : 1);
    assert.ok(waiting(next).some((step) => step.step === "n-test-1-try2-ux"));
  }
});

test("a reason is kept only where the choice asks for one", () => {
  const made = bench();
  waiting(start(made.ports, "t1"));
  const [paused] = waiting(submit(made.ports, "t1", "n-interview-1", { failed: "refused" }));
  waiting(answer(made.ports, "t1", paused.step, { choice: "retry", reason: "because" }));
  const journal = JSON.parse(made.files.get("t1") ?? "{}") as Journal;
  const kept = journal.entries.find((entry) => entry.name === paused.step)?.value;
  assert.deepEqual(kept, { value: { choice: "retry", answeredBySession: "thread" } });
});

test("the JSON is found after prose with braces, and the last object wins", () => {
  assert.deepEqual(extractJson('I ran function f() { return 1 } and got:\n{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('Earlier: {"a":1}\nFinal: {"a":2}'), { a: 2 });
  assert.equal(extractJson("{ not json }"), undefined);
});

test("every command publishes the run: who is working, on which model, since when", () => {
  const made = bench({ payload: { models: picked } });
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const [begun] = made.views;
  assert.ok(isRunView(begun));
  assert.deepEqual(
    [begun.ticket, begun.state, begun.thread, begun.orchestration],
    ["t1", "running", "main", "wf-1"],
  );
  const [working] = begun.steps;
  assert.deepEqual(
    [working.step, working.kind, working.state, working.title, working.role],
    ["n-interview-1", "agent", "running", "Requirements Analyst · interview", "analyst"],
  );
  assert.deepEqual(working.model, { instanceId: "codex", model: "gpt-6.2-sol" });
  assert.equal(working.endedAt, undefined);
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  const [done, next] = made.views.at(-1)?.steps ?? [];
  assert.deepEqual([done.state, done.thread, done.text], ["done", "a1", "R1 greet"]);
  assert.ok((done.endedAt ?? 0) > done.startedAt);
  assert.deepEqual([next.step, next.state], ["n-plan-1", "running"]);
  assert.deepEqual(
    indexOf([made.views.at(-1) as RunView], 5).runs[0].working.map((item) => item.role),
    ["planner"],
  );
});

test("a finished run publishes its report, and a question shows as waiting, then answered", () => {
  const made = bench();
  const ask = openQuestion(made);
  const asked = made.views.at(-1);
  assert.equal(asked?.state, "waiting");
  assert.deepEqual(
    asked?.steps.map((step) => [step.kind, step.state]),
    [
      ["agent", "done"],
      ["ask", "waiting"],
    ],
  );
  assert.equal(asked?.steps[0].note, "1 open question");
  waiting(answer(made.ports, "t1", ask.step, { choice: "revise", reason: "Everyone" }));
  const answered = made.views.at(-1)?.steps[1];
  assert.deepEqual(
    [answered?.state, answered?.note, answered?.text],
    ["answered", "revise", "Everyone"],
  );
  const whole = bench();
  const { reply } = drive(whole, fullRun, []);
  assert.ok(reply.ok && reply.state === "completed");
  const last = whole.views.at(-1);
  assert.deepEqual([last?.state, last?.report, last?.head], ["completed", "Done.", head]);
  assert.equal(
    last?.steps.every((step) => step.state === "done"),
    true,
  );
  start(whole.ports, "t1");
  assert.equal(whole.views.at(-1)?.updatedAt, last?.updatedAt);
});

test("a run in a folder outside Git completes from the thread with no branch or commit to show", () => {
  const made = bench({ folder: true });
  const { reply } = drive(made, fullRun, []);
  assert.ok(reply.ok && reply.state === "completed", JSON.stringify(reply));
  const result = reply.result as Record<string, unknown>;
  assert.deepEqual([result.base, result.branch, result.head], ["", "", ""]);
  const view = made.views.at(-1);
  assert.deepEqual(
    [view?.state, view?.report, view?.head, view?.branch],
    ["completed", "Done.", undefined, undefined],
  );
});

test("a journal recorded before agents were named still lists its steps", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  waiting(submit(made.ports, "t1", "n-interview-1", { thread: "a1" }));
  const journal = JSON.parse(made.files.get("t1") ?? "") as Journal;
  const bare = Object.entries(journal.issued).map(([step, { at, task }]) => [step, { at, task }]);
  made.files.set("t1", JSON.stringify({ ...journal, issued: Object.fromEntries(bare) }));
  start(made.ports, "t1");
  const steps = made.views.at(-1)?.steps ?? [];
  assert.deepEqual(
    steps.map((step) => [step.step, step.state, step.role]),
    [
      ["n-interview-1", "done", undefined],
      ["n-plan-1", "running", undefined],
    ],
  );
  assert.ok(steps.every((step) => step.title.length > 0));
});

test("a stopped run carries its reason, and the list keeps the newest runs", () => {
  const made = bench();
  const stopped = answer(made.ports, "t1", openQuestion(made).step, { choice: "stop" });
  assert.ok(stopped.ok && stopped.state === "stopped");
  const view = made.views.at(-1) as RunView;
  assert.equal(view.state, "stopped");
  assert.match(view.reason ?? "", /stopped by the user/);
  assert.equal(view.steps.at(-1)?.state, "answered");
  const older = { ...view, ticket: "t0", startedAt: view.startedAt - 1 };
  const index = indexOf([older, view], 1);
  assert.deepEqual(
    index.runs.map((run) => run.ticket),
    ["t1"],
  );
  assert.deepEqual(index.runs[0].working, []);
  assert.equal(isRunView({ schema: 2 }), false);
});

test("the user can stop a running run: its working agent shows stopped and later commands are refused", () => {
  const made = bench();
  const [first] = waiting(start(made.ports, "t1"));
  assert.ok(first.do === "delegate");
  const stopped = stop(made.ports, "t1");
  assert.ok(stopped.ok && stopped.state === "stopped", JSON.stringify(stopped));
  assert.equal(stopped.reason, "Stopped by the user");
  const view = made.views.at(-1) as RunView;
  assert.deepEqual([view.state, view.reason], ["stopped", "Stopped by the user"]);
  assert.deepEqual(
    view.steps.map((item) => item.state),
    ["stopped"],
  );
  assert.deepEqual(indexOf([view], 5).runs[0].working, []);
  const again = stop(made.ports, "t1");
  assert.ok(!again.ok && again.reason === "not-running");
  made.agent("a1", first, JSON.stringify(fullRun["n-interview-1"]));
  const late = submit(made.ports, "t1", "n-interview-1", { thread: "a1" });
  assert.ok(!late.ok && late.reason === "not-pending");
  const restarted = start(made.ports, "t1");
  assert.ok(restarted.ok && restarted.state === "stopped");
  assert.ok(!stop(made.ports, "missing").ok);
  const idle = bench();
  waiting(start(idle.ports, "t1"));
  const quiet = stop(idle.ports, "t1", "Stopped after its thread stopped");
  assert.ok(
    quiet.ok && quiet.state === "stopped" && quiet.reason === "Stopped after its thread stopped",
  );
});
