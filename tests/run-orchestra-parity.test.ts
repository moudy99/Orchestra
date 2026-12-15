import assert from "node:assert/strict";
import test from "node:test";
import { fullTeam } from "../src/adapters/template.ts";
import { defineFullTeam } from "../src/adapters/t3/full-team.ts";
import type { Flow, Op, Runtime } from "../src/adapters/t3/runtime.ts";
import { none, start as startOrchestra } from "./support/orchestra.ts";

class Stopped extends Error {}
type Script = Record<string, unknown>;
type Body = (payload: { ticket: string }, run: { id: string }) => Flow<unknown>;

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

function fake(script: Script, answers: unknown[]) {
  const seen = new Set<string>();
  const journal = new Map<string, unknown>();
  const last = { head: "" };
  const calls: { name: string }[] = [];
  const once = <A>(name: string, make: () => A): Op<A> =>
    op(() => {
      if (seen.has(name)) throw Error("Duplicate journal key " + name);
      seen.add(name);
      if (!journal.has(name)) journal.set(name, make());
      return journal.get(name) as A;
    });
  const rt: Runtime = {
    T3: {
      workflow: (name, options, body) => ({ name, options, body }),
      step: (name, _options, effect) => once(name, () => drain(effect as Op<unknown>)),
      agent: {
        try: (name) =>
          once(name, () => {
            if (!(name in script)) throw Error("Unexpected agent " + name);
            const value = script[name];
            calls.push({ name });
            const written = (value ?? {}) as { head?: string };
            if (name.startsWith("implement-") && written.head) last.head = written.head;
            const thread = { id: name };
            if (value instanceof Error)
              return { outcome: "failed" as const, reason: value.message, thread };
            return { outcome: "done" as const, value, thread };
          }),
      },
      ask: (name) =>
        once(name, () => {
          if (!answers.length) throw Error("Unexpected question " + name);
          return answers.shift();
        }),
      title: () => op(() => undefined),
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
  return { rt, journal, last, calls };
}

const pick = (choice: string, reason?: string) => ({
  value: { choice, reason, answeredBySession: "session-1" },
});
const stop = pick("stop");
const finding = { id: "R1", title: "Missing null check", evidence: "e", location: "a.ts:1" };
const bug = { id: "BUG-1", title: "Crash on empty name", reproduction: "r", evidence: "e" };
const tested = (head: string, bugs: unknown[] = [], passedCoverage = true) => ({
  head,
  passedCoverage,
  summary: "done",
  bugs,
});
const branch = "orchestra/run-1abcdefg";

function build(round: number, head: string, findings: unknown[] = []): Script {
  return {
    ["plan-" + round]: { plan: "plan " + round },
    ["implement-" + round]: { head, branch, summary: "summary " + round },
    ["review-" + round]: { head, findings },
  };
}

function testers(visit: number, head: string, bugs: unknown[] = []): Script {
  return {
    ["test-" + visit + "-functional"]: tested(head, bugs),
    ["test-" + visit + "-ux"]: tested(head),
    ["test-" + visit + "-regression"]: tested(head, bugs),
  };
}

const closing = (head = "c1"): Script => ({ "report-1": { head, report: "# Done" } });
const clean = (): Script => ({ ...build(1, "c1"), ...testers(1, "c1"), ...closing() });

type Legacy = { stopped?: string; head?: string; reviews?: number; bugs?: number };

function runLegacy(
  script: Script,
  answers: unknown[],
  extras: {
    contains?: boolean;
    minutesPerTick?: number;
    tip?: (head: string, calls: number) => string;
  } = {},
): Legacy {
  const harness = fake(script, answers);
  let tips = 0;
  const host = {
    read: () => ({ project: "p1", request: "Add a greeting", requirements: "R1 greet" }),
    commit: (_root: string, ref: string) => {
      if (!ref.startsWith("refs/heads/")) return "b0";
      const head = harness.last.head || "b0";
      if (!extras.tip) return head;
      tips += 1;
      return extras.tip(head, tips);
    },
    contains: () => extras.contains ?? true,
    now: () => (tips += (extras.minutesPerTick ?? 0) * 60_000),
  };
  const flow = defineFullTeam(harness.rt, fullTeam, host) as unknown as { body: Body };
  try {
    const result = drain(flow.body({ ticket: "t1" }, { id: "run-1abcdefghijk" })) as {
      head: string;
      reviewCorrections: number;
      bugCorrections: number;
    };
    return { head: result.head, reviews: result.reviewCorrections, bugs: result.bugCorrections };
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
    return { stopped: error.message };
  }
}

function remap(script: Script): Script {
  return Object.fromEntries(
    Object.entries(script).map(([key, value]) => {
      if (value instanceof Error) return ["n-" + key, value] as const;
      const entry = { ...(value as Record<string, unknown>) };
      if (entry.branch === branch) entry.branch = "orchestra/run-1";
      return ["n-" + key, entry] as const;
    }),
  );
}

type Fresh = { stopped?: string; head?: string; fixes?: number };

function runLegacyOrder(script: Script, answers: unknown[]): string[] {
  const harness = fake(script, answers);
  const host = {
    read: () => ({ project: "p1", request: "Add a greeting", requirements: "R1 greet" }),
    commit: (_root: string, ref: string) =>
      ref.startsWith("refs/heads/") ? harness.last.head || "b0" : "b0",
    contains: () => true,
    now: () => 0,
  };
  const flow = defineFullTeam(harness.rt, fullTeam, host) as unknown as { body: Body };
  drain(flow.body({ ticket: "t1" }, { id: "run-1abcdefghijk" }));
  return harness.calls.map((call) => call.name);
}

function runFreshOrder(script: Script, answers: unknown[]): string[] {
  const run = startOrchestra(remap(script), answers, {
    payload: { requirements: "R1 greet" },
  });
  return run.calls.map((call) => call.name);
}

function runFresh(
  script: Script,
  answers: unknown[],
  extras: {
    contains?: boolean;
    minutesPerTick?: number;
    tip?: (head: string, calls: number) => string;
  } = {},
): Fresh {
  const run = startOrchestra(remap(script), answers, {
    payload: { requirements: "R1 greet" },
    extras,
  });
  if (run.stopped !== undefined) return { stopped: String(run.stopped) };
  const result = run.result as { head: string; fixes: number };
  return { head: result.head, fixes: result.fixes };
}

function same(a: Legacy, b: Fresh, label: string) {
  if (a.stopped === undefined) {
    assert.equal(
      b.stopped,
      undefined,
      label + ": the new engine stopped where the old one finished",
    );
    assert.equal(b.head, a.head, label + ": heads differ");
    return;
  }
  assert.notEqual(
    b.stopped,
    undefined,
    label + ": the new engine finished where the old one stopped",
  );
}

test("parity: a clean run finishes with the same head", () => {
  const script = clean();
  same(runLegacy(script, [pick("approve")]), runFresh(script, [pick("approve")]), "clean");
});

test("parity: a clean run visits the same steps in the same order", () => {
  const script = clean();
  const legacy = runLegacyOrder(script, [pick("approve")]);
  const fresh = runFreshOrder(script, [pick("approve")]);
  assert.deepEqual(
    fresh.slice(0, 3),
    legacy.slice(0, 3).map((name) => "n-" + name),
  );
  assert.equal(fresh.at(-1), "n-" + legacy.at(-1));
  const testers = (names: string[]) => names.filter((name) => name.includes("-test-")).sort();
  assert.deepEqual(testers(fresh), testers(legacy.map((name) => "n-" + name)));
});

test("parity: a scored finding routes back and finishes with the corrected head", () => {
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 8, reason: "crash" }] },
    ...build(2, "c2"),
    ...testers(1, "c2"),
    ...closing("c2"),
  };
  const legacy = runLegacy(script, [pick("approve")]);
  const fresh = runFresh(script, [pick("approve")]);
  same(legacy, fresh, "review fix");
  assert.equal(legacy.reviews, 1);
  assert.equal(fresh.fixes, 1);
});

test("parity: an advisory finding is not corrected", () => {
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 5, reason: "style" }] },
    ...testers(1, "c1"),
    ...closing(),
  };
  const legacy = runLegacy(script, [pick("approve")]);
  const fresh = runFresh(script, [pick("approve")]);
  same(legacy, fresh, "advisory");
  assert.equal(legacy.reviews, 0);
  assert.equal(fresh.fixes, 0);
});

test("parity: a valid bug routes back through plan, implement and review", () => {
  const script = {
    ...build(1, "c1"),
    ...testers(1, "c1", [bug]),
    "validate-1": {
      head: "c1",
      decisions: ["functional:BUG-1", "regression:BUG-1"].map((id) => ({
        id,
        verdict: "valid",
        rationale: "r",
      })),
    },
    ...build(2, "c2"),
    ...testers(2, "c2"),
    "validate-2": { head: "c2", decisions: [] },
    ...closing("c2"),
  };
  const legacy = runLegacy(script, [pick("approve")]);
  const fresh = runFresh(script, [pick("approve")]);
  same(legacy, fresh, "bug fix");
  assert.equal(legacy.bugs, 1);
  assert.equal(fresh.fixes, 1);
});

test("parity: a stale review is retried once and then the run stops", () => {
  const stale = { head: "old", findings: [] };
  const script = {
    ...clean(),
    "review-1": stale,
    "review-1-try2": { head: "c1", findings: [] },
  };
  const legacy = runLegacy(script, [pick("approve")]);
  const fresh = runFresh(script, [pick("approve")]);
  same(legacy, fresh, "stale review recovered");
  const stuck = { ...clean(), "review-1": stale, "review-1-try2": stale };
  const legacyStuck = runLegacy(stuck, [pick("approve"), stop]);
  const freshStuck = runFresh(stuck, [pick("approve"), stop]);
  same(legacyStuck, freshStuck, "stale review stuck");
});

test("parity: incomplete tester coverage stops both engines", () => {
  const script = {
    ...build(1, "c1"),
    ...testers(1, "c1"),
    "test-1-functional": tested("c1", [], false),
    "test-1-try2-functional": tested("c1", [], false),
    "test-1-try2-ux": tested("c1"),
    "test-1-try2-regression": tested("c1"),
    ...closing(),
  };
  const legacy = runLegacy(script, [pick("approve"), stop]);
  const fresh = runFresh(script, [pick("approve"), stop]);
  same(legacy, fresh, "coverage");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: declining or staying silent stops before any agent runs", () => {
  const script = clean();
  const declined = runLegacy(script, [pick("stop")]);
  const freshDeclined = runFresh(script, [pick("stop")]);
  same(declined, freshDeclined, "declined");
  assert.ok(declined.stopped);
  const silent = runLegacy(script, [none]);
  const freshSilent = runFresh(script, [none]);
  same(silent, freshSilent, "silent");
  assert.ok(silent.stopped);
});

test("parity: an analyst draft with open questions, then a revision, then approval", () => {
  const script = {
    ...clean(),
    "interview-1": { requirements: "A1 hello", openQuestions: ["tone?"] },
    "interview-2": { requirements: "A1 hello, formal", openQuestions: [] },
  };
  const answers = () => [pick("revise", "formal"), pick("approve")];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "requirements revision");
  assert.equal(legacy.head, "c1");
});

test("parity: an inconclusive bug ruled valid routes back for a correction", () => {
  const script = {
    ...build(1, "c1"),
    ...testers(1, "c1", [bug]),
    "validate-1": {
      head: "c1",
      decisions: ["functional:BUG-1", "regression:BUG-1"].map((id) => ({
        id,
        verdict: "inconclusive",
        rationale: "r",
      })),
    },
    ...build(2, "c2"),
    ...testers(2, "c2"),
    "validate-2": { head: "c2", decisions: [] },
    ...closing("c2"),
  };
  const answers = () => [pick("approve"), pick("valid")];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "evidence ruling");
  assert.equal(legacy.bugs, 1);
  assert.equal(fresh.fixes, 1);
});

test("parity: the review allowance stops both engines on the fourth correction", () => {
  const heads = ["c1", "c2", "c3", "c4", "c5"];
  const script: Script = { ...build(1, heads[0]) };
  for (let round = 1; round <= 4; round++) {
    Object.assign(script, build(round, heads[round - 1], [finding]));
    script["score-" + round] = {
      head: heads[round - 1],
      decisions: [{ id: "R1", score: 9, reason: "needed" }],
    };
    Object.assign(script, build(round + 1, heads[round]));
  }
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "correction limit");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a score out of range is held twice and then the run stops", () => {
  const base = { ...build(1, "c1", [finding]), ...testers(1, "c1"), ...closing() };
  const wild = { head: "c1", decisions: [{ id: "R1", score: 11, reason: "x" }] };
  const script = { ...base, "score-1": wild, "score-1-try2": wild };
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "score range");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: one issue corrected past its allowance stops both engines", () => {
  const scored = (head: string) => ({ head, decisions: [{ id: "R1", score: 9, reason: "still" }] });
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": scored("c1"),
    ...build(2, "c2", [finding]),
    "score-2": scored("c2"),
    ...build(3, "c3", [finding]),
    "score-3": scored("c3"),
  };
  const legacy = runLegacy(script, [pick("approve")]);
  const fresh = runFresh(script, [pick("approve")]);
  same(legacy, fresh, "issue limit");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a writer with no new commit twice stops both engines", () => {
  const unchanged = { head: "c1", branch, summary: "s" };
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 9, reason: "x" }] },
    "plan-2": { plan: "plan 2" },
    "implement-2": unchanged,
    "implement-2-try2": unchanged,
  };
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "no new commit");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a paused step can be retried until it passes", () => {
  const blocked = tested("c1", [], false);
  const retest = (attempt: number, ux: unknown): Script => ({
    ["test-1-try" + attempt + "-functional"]: tested("c1"),
    ["test-1-try" + attempt + "-ux"]: ux,
    ["test-1-try" + attempt + "-regression"]: tested("c1"),
  });
  const script = {
    ...clean(),
    "test-1-ux": blocked,
    ...retest(2, blocked),
    ...retest(3, blocked),
    ...retest(4, tested("c1")),
  };
  const answers = () => [pick("approve"), pick("retry"), pick("retry")];
  const legacy = runLegacy(script, answers());
  const fresh = runFresh(script, answers());
  same(legacy, fresh, "retry until pass");
  assert.equal(legacy.head, "c1");
});

test("parity: an analyst that returns nothing is asked again", () => {
  const script = {
    ...clean(),
    "interview-1": { requirements: " ", openQuestions: [] },
    "interview-1-try2": { requirements: "A1", openQuestions: [] },
  };
  const legacy = runLegacy(script, [pick("approve")], {});
  const fresh = runFresh(script, [pick("approve")], {});
  same(legacy, fresh, "empty requirements");
  assert.equal(legacy.head, "c1");
});

test("parity: a branch that does not contain the starting commit stops both engines", () => {
  const script = {
    ...clean(),
    "implement-1-try2": { head: "c1", branch, summary: "s" },
  };
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers(), { contains: false });
  const fresh = runFresh(script, answers(), { contains: false });
  same(legacy, fresh, "unrelated branch");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a failed writer is paused and can be retried on the same thread", () => {
  const script = {
    ...clean(),
    "implement-1": Error("429 rate limit exceeded"),
    "implement-1-try2": build(1, "c1")["implement-1"],
  };
  const answers = () => [pick("approve"), pick("retry")];
  const legacy = runLegacy(script, answers(), {});
  const fresh = runFresh(script, answers(), {});
  same(legacy, fresh, "writer failure");
  assert.equal(legacy.head, "c1");
});

test("parity: two testers using the same bug id are kept apart", () => {
  const other = { ...bug, title: "Wrong colour" };
  const script = {
    ...clean(),
    "test-1-functional": tested("c1", [bug]),
    "test-1-ux": tested("c1", [other]),
    "validate-1": {
      head: "c1",
      decisions: ["functional:BUG-1", "ux:BUG-1"].map((id) => ({
        id,
        verdict: "invalid",
        rationale: "r",
      })),
    },
  };
  const legacy = runLegacy(script, [pick("approve")], {});
  const fresh = runFresh(script, [pick("approve")], {});
  same(legacy, fresh, "shared bug ids");
  assert.equal(legacy.head, "c1");
});

test("parity: a stale final report stops both engines", () => {
  const script = {
    ...clean(),
    "report-1": { head: "old", report: "# Done" },
    "report-1-try2": { head: "old", report: "# Done" },
  };
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers(), {});
  const fresh = runFresh(script, answers(), {});
  same(legacy, fresh, "stale report");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: the run clock stops both engines", () => {
  const script = clean();
  const answers = () => [pick("approve")];
  const legacy = runLegacy(script, answers(), { minutesPerTick: 60 });
  const fresh = runFresh(script, answers(), { minutesPerTick: 60 });
  same(legacy, fresh, "run clock");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a report about an older commit is retried and then published", () => {
  const script = {
    ...clean(),
    "report-1": { head: "old", report: "# Old" },
    "report-1-try2": { head: "c1", report: "# Done" },
  };
  const legacy = runLegacy(script, [pick("approve")], {});
  const fresh = runFresh(script, [pick("approve")], {});
  same(legacy, fresh, "report retry");
  assert.equal(legacy.head, "c1");
});

test("parity: only an app answer can retry a failed step", () => {
  const script = { ...clean(), "implement-1": Error("tool crashed") };
  const answers = () => [pick("approve"), { value: { choice: "retry" } }, stop];
  const legacy = runLegacy(script, answers(), {});
  const fresh = runFresh(script, answers(), {});
  same(legacy, fresh, "tool retry");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});

test("parity: a partial decision list is retried and then stops", () => {
  const partial = {
    head: "c1",
    decisions: ["functional:BUG-1"].map((id) => ({ id, verdict: "inconclusive", rationale: "r" })),
  };
  const script = {
    ...build(1, "c1"),
    ...testers(1, "c1", [bug]),
    "validate-1": partial,
    "validate-1-try2": partial,
  };
  const answers = () => [pick("approve"), stop];
  const legacy = runLegacy(script, answers(), {});
  const fresh = runFresh(script, answers(), {});
  same(legacy, fresh, "partial decisions");
  assert.ok(legacy.stopped);
  assert.ok(fresh.stopped);
});
