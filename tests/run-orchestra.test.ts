import assert from "node:assert/strict";
import test from "node:test";
import { migrateStarter } from "../src/adapters/migrate-team.ts";
import { defineOrchestra, workflowName } from "../src/adapters/t3/orchestra.ts";
import { readOnlyModes } from "../src/adapters/t3/kinds/mode.ts";
import { freezeRevision, type WorkflowDocument } from "../src/domain/revision.ts";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import type { Fields, Flow, Op, Runtime } from "../src/adapters/t3/runtime.ts";

class Stopped extends Error {}
const none = Symbol("none");
type Call = { name: string; options: Fields };
type Body = (payload: Record<string, unknown>, run: { id: string }) => Flow<unknown>;

function op<A>(make: () => A): Op<A> {
  return { [Symbol.iterator]: () => ({ next: () => ({ done: true as const, value: make() }) }) };
}

function drain<A>(pending: Op<A>): A {
  const steps = pending[Symbol.iterator]();
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

function schema(): Runtime["Schema"] {
  return {
    String: "string",
    Number: "number",
    Boolean: "boolean",
    Struct: (fields) => ({ fields }),
    Array: (item) => ({ item }),
    Literals: (values) => ({ values }),
    Record: (key, value) => ({ key, value }),
    optional: (value) => ({ optional: value }),
  };
}

type Extras = Readonly<{
  journal?: Map<string, unknown>;
  minutesPerTick?: number;
  tip?: (head: string, calls: number) => string;
  contains?: boolean;
}>;

function harness(script: Record<string, unknown>, answers: unknown[], extras: Extras = {}) {
  const journal = extras.journal ?? new Map<string, unknown>();
  const clock = { at: 0, calls: 0 };
  const seen = new Set<string>();
  const calls: Call[] = [];
  const asks: Call[] = [];
  const labels: { title: string[]; tags: string[][]; subjects: Fields[] } = {
    title: [],
    tags: [],
    subjects: [],
  };
  const once = <A>(name: string, make: () => A): Op<A> =>
    op(() => {
      if (seen.has(name)) throw Error("Duplicate journal key " + name);
      seen.add(name);
      if (!journal.has(name)) journal.set(name, make());
      return journal.get(name) as A;
    });
  const attempt = (name: string, options: Fields) =>
    once(name, () => {
      calls.push({ name, options });
      if (!(name in script)) throw Error("Unexpected agent " + name);
      const value = script[name];
      const thread = { id: name };
      if (value instanceof Error)
        return { outcome: "failed" as const, reason: value.message, thread };
      return { outcome: "done" as const, value, thread };
    });
  const ask = (name: string, options: Fields) =>
    once(name, () => {
      asks.push({ name, options });
      if (!answers.length) throw Error("Unexpected question " + name);
      clock.at += 0;
      return answers.shift();
    });
  const rt: Runtime = {
    T3: {
      workflow: (name, options, body) => ({ name, options, body }),
      step: (name, _options, effect) => once(name, () => drain(effect as Op<unknown>)),
      agent: { try: attempt },
      ask,
      title: (text) => {
        labels.title.push(text);
        return op(() => undefined);
      },
      tags: (values) => {
        labels.tags.push([...values]);
        return op(() => undefined);
      },
      subject: (fields) => {
        labels.subjects.push(fields);
        return op(() => undefined);
      },
      stop: (reason) =>
        op((): never => {
          throw new Stopped(reason);
        }),
    },
    Effect: {
      sync: (thunk) => op(thunk),
      fn: (body) => body,
      all: (ops) => op(() => ops.map(drain)),
    },
    Schema: schema(),
    Option: { isNone: (option) => option === none },
  };
  return { rt, calls, asks, labels, journal, clock };
}

function document(): WorkflowDocument {
  return migrateStarter("templates/full-team");
}

function stored(doc: WorkflowDocument = document()) {
  const frozen = freezeRevision(doc, sha256);
  assert.ok(frozen.ok);
  return {
    workflowId: "wf-1",
    revision: 1,
    parent: null,
    name: "Full Team",
    executionDigest: frozen.revision.executionDigest,
    document: doc,
    graph: {},
  };
}

function payload(extra: Record<string, unknown> = {}) {
  return {
    ticket: "t1",
    project: "/p",
    request: "Add a greeting",
    orchestration: "wf-1",
    revision: 1,
    requestSha256: "abc",
    ...extra,
  };
}

function start(
  script: Record<string, unknown>,
  answers: unknown[],
  extra: { payload?: Record<string, unknown>; library?: unknown; extras?: Extras } = {},
) {
  const fake = harness(script, answers, extra.extras);
  const host = {
    read: () => payload(extra.payload),
    library: () => ("library" in extra ? extra.library : stored()) as never,
    commit: (_root: string, ref: string) => {
      fake.clock.calls += 1;
      if (ref.startsWith("refs/heads/")) {
        const written = (script["n-implement-1"] ?? {}) as { head?: string };
        const tip = extra.extras?.tip ?? ((value: string) => value);
        return tip(written.head ?? "b0", fake.clock.calls);
      }
      return "b0";
    },
    contains: () => extra.extras?.contains ?? true,
    now: () => (fake.clock.at += (extra.extras?.minutesPerTick ?? 0) * 60_000),
  };
  const definition = defineOrchestra(fake.rt, host) as unknown as { name: string; body: Body };
  const body = definition.body;
  let stopped: string | undefined;
  let result: unknown;
  try {
    result = drain(body(payload(extra.payload), { id: "run-1" }) as unknown as Op<unknown>);
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
    stopped = error.message;
  }
  return { ...fake, stopped, result, definition };
}

const approved = (reason?: string) => ({
  value: { choice: "approve", reason, answeredBySession: "session-1" },
});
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
  assert.equal(run.labels.title[0], "Orchestra · Full Team · Add a greeting");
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

test("read-only agents take their runtime mode from one table, empty until S3 is recorded", () => {
  assert.deepEqual(readOnlyModes, {});
  const run = start(fullRun, [approved()]);
  const reader = run.calls.find((call) => call.name.startsWith("n-review-1"));
  assert.ok(reader);
  assert.equal("runtimeMode" in reader.options, false);
});
