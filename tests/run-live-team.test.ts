import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fullTeam } from "../src/adapters/template.ts";
import { defineFullTeam, workflowName } from "../src/adapters/t3/full-team.ts";
import { containsCommit, resolveCommit, workingState } from "../src/adapters/git/head.ts";
import { requestReader } from "../src/adapters/t3/requests.ts";
import type { Fields, Flow, Op, Payload, Runtime } from "../src/adapters/t3/runtime.ts";

class Stopped extends Error {}
const none = Symbol("none");
type Script = Record<string, unknown>;
type Tip = (head: string, calls: number) => string;
type Extras = Readonly<{
  tip?: Tip;
  base?: string;
  journal?: Map<string, unknown>;
  minutesPerTick?: number;
  waitMinutes?: number;
  contains?: boolean;
}>;
type Call = { name: string; options: Fields };
type Body = (payload: { ticket: string }, run: { id: string }) => Flow<unknown>;
type Outcome = { branch: string; head: string; report: string; reviewCorrections: number };

function op<A>(make: () => A): Op<A> {
  return { [Symbol.iterator]: () => ({ next: () => ({ done: true as const, value: make() }) }) };
}

function drain<A>(pending: Op<A>): A {
  const steps = pending[Symbol.iterator]();
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

function fakeSchema(): Runtime["Schema"] {
  return {
    String: "string",
    Number: "number",
    Boolean: "boolean",
    Struct: (fields) => ({ fields }),
    Array: (item) => ({ item }),
    Literals: (values) => ({ values }),
    Record: (key, value) => ({ key, value }),
    optional: (schema) => ({ optional: schema }),
  };
}

function host(script: Script, answers: unknown[], extras: Extras) {
  const { journal = new Map<string, unknown>(), waitMinutes = 0, minutesPerTick = 0 } = extras;
  const clock = { at: 0 };
  const now = () => (clock.at += minutesPerTick * 60_000);
  const calls: Call[] = [];
  const last = { head: "" };
  const asks: Call[] = [];
  const seen = new Set<string>();
  const once = <A>(name: string, make: () => A): Op<A> =>
    op(() => {
      if (seen.has(name)) throw Error("Duplicate journal key " + name);
      seen.add(name);
      if (!journal.has(name)) journal.set(name, make());
      const value = journal.get(name) as A;
      const head = (value as { value?: { head?: string } } | null)?.value?.head;
      if (name.startsWith("implement-") && head) last.head = head;
      return value;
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
      clock.at += waitMinutes * 60_000;
      return answers.shift();
    });
  const stop = (reason: string) =>
    op((): never => {
      throw new Stopped(reason);
    });
  const rt: Runtime = {
    T3: {
      workflow: (name, options, body) => ({ name, options, body }),
      step: (name, _options, effect) => once(name, () => drain(effect as Op<unknown>)),
      agent: { try: attempt },
      ask,
      title: () => op(() => undefined),
      stop,
    },
    Effect: {
      sync: (thunk) => op(thunk),
      fn: (body) => body,
      all: (ops) => op(() => ops.map(drain)),
    },
    Schema: fakeSchema(),
    Option: { isNone: (option) => option === none },
  };
  return { rt, calls, asks, last, journal, now };
}

function start(
  script: Script,
  answers: unknown[],
  payload: Partial<Payload> = {},
  extras: Extras = {},
) {
  const { tip = (head: string) => head, base = "b0" } = extras;
  const fake = host(script, answers, extras);
  const input = { project: "p1", request: "Add a greeting", requirements: "R1 greet", ...payload };
  const read = (ticket: string) => ({ ...input, request: input.request + " " + ticket });
  const count = { tips: 0 };
  const commit = (_root: string, ref: string) =>
    ref.startsWith("refs/heads/") ? tip(fake.last.head, ++count.tips) : base;
  const contains = () => extras.contains ?? true;
  const flow = defineFullTeam(fake.rt, fullTeam, { read, commit, contains, now: fake.now }) as {
    name: string;
    options: Fields;
    body: Body;
  };
  const result = () => drain(flow.body({ ticket: "t1" }, { id: "run-1abcdefghijk" })) as Outcome;
  const names = () => fake.calls.map((call) => call.name);
  const briefOf = (name: string) => String(fake.calls.find((c) => c.name === name)?.options.brief);
  const optionsOf = (name: string) => fake.calls.find((c) => c.name === name)?.options ?? {};
  return { ...fake, flow, result, names, briefOf, optionsOf };
}

const pick = (choice: string, reason?: string) => ({
  value: { choice, reason, answeredBySession: "session-1" },
});
const located = "Branch orchestra/run-1abcdefg\\. Head ";
const branch = "orchestra/run-1abcdefg";
const finding = { id: "R1", title: "Missing null check", evidence: "e", location: "a.ts:1" };
const bug = { id: "BUG-1", title: "Crash on empty name", reproduction: "r", evidence: "e" };
const tested = (head: string, bugs: unknown[] = [], passedCoverage = true) => ({
  head,
  passedCoverage,
  summary: "done",
  bugs,
});

function build(round: number, head: string, findings: unknown[] = []): Script {
  return {
    ["plan-" + round]: { plan: "plan " + round },
    ["implement-" + round]: { head, branch, summary: "summary " + round },
    ["review-" + round]: { head, findings },
  };
}

function tests(visit: number, head: string, bugs: unknown[] = []): Script {
  return {
    ["test-" + visit + "-functional"]: tested(head, bugs),
    ["test-" + visit + "-ux"]: tested(head),
    ["test-" + visit + "-regression"]: tested(head, bugs),
  };
}

const closing = (head = "c1"): Script => ({ "report-1": { head, report: "# Done" } });
const clean = (): Script => ({ ...build(1, "c1"), ...tests(1, "c1"), ...closing() });
const both = (verdict: string) =>
  ["functional:BUG-1", "regression:BUG-1"].map((id) => ({ id, verdict, rationale: "r" }));

test("registers the durable workflow with a payload contract and question kinds", () => {
  const { flow } = start({}, []);
  assert.equal(flow.name, workflowName);
  assert.equal(flow.options.version, 1);
  assert.deepEqual(Object.keys(flow.options.asks as object), ["scope", "evidence", "paused"]);
  const { fields } = flow.options.payload as { fields: Fields };
  assert.deepEqual(Object.keys(fields), ["ticket"]);
});

test("loads the request named by the ticket from the request folder only", () => {
  const folder = mkdtempSync(join(tmpdir(), "orchestra-requests-"));
  const request = { project: join(folder, "repo"), request: "Greet" };
  writeFileSync(join(folder, "greet-1.json"), JSON.stringify(request));
  const read = requestReader(folder);
  assert.deepEqual(read("greet-1"), request);
  for (const ticket of ["../greet-1", "a/b", "a\\b", "", "-x", "a.json", "C:greet-1"])
    assert.throws(() => read(ticket), /Invalid Orchestra ticket name/);
  assert.throws(() => read("missing"), /ENOENT/);
  writeFileSync(join(folder, "relative.json"), JSON.stringify({ project: "p1", request: "x" }));
  assert.throws(() => read("relative"), /absolute folder path/);
});

test("reads the request for the started ticket before any agent runs", () => {
  const run = start(clean(), [pick("approve")]);
  run.result();
  assert.match(run.briefOf("report-1"), /Add a greeting t1/);
});

test("runs the fixed route once when review and tests are clean", () => {
  const run = start(clean(), [pick("approve")]);
  const outcome = run.result();
  assert.deepEqual(run.names(), [
    "plan-1",
    "implement-1",
    "review-1",
    "test-1-functional",
    "test-1-ux",
    "test-1-regression",
    "report-1",
  ]);
  assert.equal(outcome.head, "c1");
  assert.equal(outcome.branch, branch);
  assert.equal(outcome.report, "# Done");
  assert.equal(run.optionsOf("plan-1").model, undefined);
  assert.equal(run.optionsOf("plan-1").timeout, "30 minutes");
  assert.match(run.briefOf("implement-1"), /R1 greet/);
  assert.match(run.briefOf("implement-1"), /plan 1/);
  assert.match(run.briefOf("implement-1"), /orchestra\/run-1abcdefg/);
  assert.match(run.briefOf("implement-1"), /Never push/);
});

test("binds the scope question to the requirements revision it shows", () => {
  const run = start(clean(), [pick("approve")]);
  run.result();
  const [scope] = run.asks;
  const data = scope.options.data as { revision: string; body: string };
  assert.equal(scope.options.kind, "scope");
  assert.equal(data.body, "R1 greet");
  assert.match(data.revision, /^[0-9a-f]{64}$/);
  assert.ok(String(scope.options.title).includes(data.revision.slice(0, 8)));
  assert.equal(scope.name, "confirm-1-" + data.revision.slice(0, 8));
});

test("does no work before approval and stops when the user declines or stays silent", () => {
  const declined = start(clean(), [pick("stop")]);
  assert.throws(declined.result, /confirm: stopped by the user/);
  assert.deepEqual(declined.names(), []);
  const silent = start(clean(), [none]);
  assert.throws(silent.result, /confirmation timed out/);
  assert.deepEqual(silent.names(), []);
});

test("drafts requirements with the analyst when none are supplied", () => {
  const script = {
    ...clean(),
    "interview-1": { requirements: "A1 hello", openQuestions: ["tone?"] },
    "interview-2": { requirements: "A1 hello, formal", openQuestions: [] },
  };
  const answers = [pick("revise", "formal"), pick("approve")];
  const run = start(script, answers, { requirements: undefined });
  run.result();
  assert.equal(run.names()[0], "interview-1");
  const [first, second] = run.asks.map((ask) => ask.options);
  assert.equal((first.data as { body: string }).body, "A1 hello\n\n## Open questions\n\n- tone?");
  assert.match(String(first.title), /need your decisions before approval/);
  const offered = (options: Fields) =>
    (options.choices as { value: string }[]).map((choice) => choice.value);
  assert.deepEqual(offered(first), ["revise", "stop"]);
  assert.deepEqual(offered(second), ["approve", "revise", "stop"]);
  assert.match(run.briefOf("plan-1"), /A1 hello, formal/);
  const forced = start(script, [pick("approve"), pick("stop")], { requirements: undefined });
  assert.throws(forced.result, /open questions must be answered before approval/);
});

test("sends revision feedback to the analyst and asks again about the new revision", () => {
  const script = {
    ...clean(),
    "interview-2": { requirements: "R1 greet politely", openQuestions: [] },
  };
  const run = start(script, [pick("revise", "be polite"), pick("approve")]);
  run.result();
  assert.equal(run.names()[0], "interview-2");
  assert.match(run.briefOf("interview-2"), /be polite/);
  const [one, two] = run.asks.map((ask) => ask.name);
  assert.match(one, /^confirm-1-[0-9a-f]{8}$/);
  assert.match(two, /^confirm-2-[0-9a-f]{8}$/);
  assert.notEqual(one.slice(-8), two.slice(-8));
  const [first, second] = run.asks.map(
    (ask) => (ask.options.data as { revision: string }).revision,
  );
  assert.notEqual(first, second);
  assert.match(run.briefOf("implement-1"), /greet politely/);
});

test("routes a finding scored above five back through plan, implement and review", () => {
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 8, reason: "crash" }] },
    ...build(2, "c2"),
    ...tests(1, "c2"),
    ...closing("c2"),
  };
  const run = start(script, [pick("approve")]);
  const outcome = run.result();
  assert.equal(outcome.head, "c2");
  assert.equal(outcome.reviewCorrections, 1);
  assert.deepEqual(run.optionsOf("plan-2").thread, { id: "plan-1" });
  assert.deepEqual(run.optionsOf("implement-2").thread, { id: "implement-1" });
  assert.equal(run.optionsOf("implement-2").project, undefined);
  assert.match(run.briefOf("implement-2"), /Missing null check/);
  assert.equal(run.optionsOf("review-2").thread, undefined);
  assert.match(run.briefOf("report-1"), /"gate":"review"/);
});

test("keeps a finding scored five or below advisory", () => {
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 5, reason: "style" }] },
    ...tests(1, "c1"),
    ...closing(),
  };
  const run = start(script, [pick("approve")]);
  assert.equal(run.result().reviewCorrections, 0);
  assert.ok(!run.names().includes("plan-2"));
});

test("retries a stale review once with the reason, then stops", () => {
  const stale = { head: "old", findings: [] };
  const recovered = start(
    { ...clean(), "review-1": stale, "review-1-try2": { head: "c1", findings: [] } },
    [pick("approve")],
  );
  assert.equal(recovered.result().head, "c1");
  assert.match(recovered.briefOf("review-1-try2"), /stale review/);
  assert.doesNotMatch(recovered.briefOf("report-1"), /previous result was rejected/);
  const twice = { ...clean(), "review-1": stale, "review-1-try2": stale };
  const stuck = start(twice, [pick("approve"), pick("stop")]);
  assert.throws(stuck.result, RegExp("Stopped at review: stale review\\. " + located + "c1"));
  assert.ok(!stuck.names().includes("report-1"));
  assert.equal(stuck.asks[1].name, "review-1-try2-paused");
  assert.equal(stuck.asks[1].options.kind, "paused");
  assert.match(String(stuck.asks[1].options.title), /^Paused at review: stale review/);
});

test("rejects scores that are out of range or do not cover every finding", () => {
  const base = { ...build(1, "c1", [finding]), ...tests(1, "c1"), ...closing() };
  const wild = { head: "c1", decisions: [{ id: "R1", score: 11, reason: "x" }] };
  const range = start({ ...base, "score-1": wild, "score-1-try2": wild }, [pick("approve"), none]);
  assert.throws(range.result, /score out of range/);
  const missing = { head: "c1", decisions: [] };
  const gaps = start({ ...base, "score-1": missing, "score-1-try2": missing }, [
    pick("approve"),
    pick("stop"),
  ]);
  assert.throws(gaps.result, /stale or incomplete decisions/);
});

test("stops at the correction limit for one issue instead of looping", () => {
  const scored = (head: string) => ({ head, decisions: [{ id: "R1", score: 9, reason: "still" }] });
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": scored("c1"),
    ...build(2, "c2", [finding]),
    "score-2": scored("c2"),
    ...build(3, "c3", [finding]),
    "score-3": scored("c3"),
  };
  const run = start(script, [pick("approve")]);
  assert.throws(
    run.result,
    RegExp("Stopped at score: issue limit\\. Open issues: R1\\. " + located + "c3"),
  );
});

test("corrects a valid bug and retests the new commit with every tester", () => {
  const script = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": { head: "c1", decisions: both("valid") },
    ...build(2, "c2"),
    ...tests(2, "c2"),
    ...closing("c2"),
  };
  const run = start(script, [pick("approve")]);
  assert.equal(run.result().head, "c2");
  assert.match(run.briefOf("implement-2"), /Crash on empty name/);
  assert.equal(run.briefOf("validate-1").split('"id":"functional:BUG-1"').length, 2);
  assert.equal(run.briefOf("validate-1").split('"id":"regression:BUG-1"').length, 2);
  assert.match(run.briefOf("test-2-ux"), /functional:BUG-1/);
  assert.equal(run.names().filter((name) => name.startsWith("test-2-")).length, 3);
});

test("asks the user when bug evidence is inconclusive", () => {
  const script = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": { head: "c1", decisions: both("inconclusive") },
    ...closing(),
  };
  const dismissed = start(script, [pick("approve"), pick("invalid")]);
  assert.equal(dismissed.result().head, "c1");
  assert.equal(dismissed.asks[1].name, "validate-1-evidence");
  assert.equal(dismissed.asks[1].options.kind, "evidence");
  const shown = (dismissed.asks[1].options.data as { body: string }).body;
  assert.match(shown, /### functional:BUG-1 · Crash on empty name\n\nr\n\ne/);
  assert.match(dismissed.briefOf("report-1"), /"userRuling":"invalid"/);
  const open = start(script, [pick("approve"), pick("stop")]);
  assert.throws(open.result, /bug evidence unresolved: functional:BUG-1, regression:BUG-1/);
});

const retest = (attempt: number, ux: unknown): Script => ({
  ["test-1-try" + attempt + "-functional"]: tested("c1"),
  ["test-1-try" + attempt + "-ux"]: ux,
  ["test-1-try" + attempt + "-regression"]: tested("c1"),
});

test("retries incomplete tester coverage once with the reason, then asks", () => {
  const blocked = tested("c1", [], false);
  const script = { ...clean(), "test-1-ux": blocked, ...retest(2, blocked) };
  const run = start(script, [pick("approve"), pick("stop")]);
  assert.throws(run.result, /incomplete test coverage: ux/);
  assert.match(run.briefOf("test-1-try2-ux"), /previous result was rejected/);
  assert.match(run.briefOf("test-1-try2-ux"), /incomplete test coverage: ux/);
  assert.equal(run.asks[1].name, "test-1-try2-paused");
  assert.ok(!run.names().includes("report-1"));
});

test("lets the user retry a paused step as often as needed", () => {
  const blocked = tested("c1", [], false);
  const script = {
    ...clean(),
    "test-1-ux": blocked,
    ...retest(2, blocked),
    ...retest(3, blocked),
    ...retest(4, tested("c1")),
  };
  const run = start(script, [pick("approve"), pick("retry"), pick("retry")]);
  assert.equal(run.result().head, "c1");
  assert.deepEqual(
    run.asks.slice(1).map((ask) => ask.name),
    ["test-1-try2-paused", "test-1-try3-paused"],
  );
  assert.equal(new Set(run.names()).size, run.names().length);
});

test("does not offer a retry once a correction limit is reached", () => {
  const scored = (head: string) => ({ head, decisions: [{ id: "R1", score: 9, reason: "still" }] });
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": scored("c1"),
    ...build(2, "c2", [finding]),
    "score-2": scored("c2"),
    ...build(3, "c3", [finding]),
    "score-3": scored("c3"),
  };
  const run = start(script, [pick("approve")]);
  assert.throws(run.result, /issue limit/);
  assert.equal(run.asks.length, 1);
});

test("stops when the implementer reports no new commit twice", () => {
  const same = { head: "c1", branch, summary: "s" };
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 9, reason: "x" }] },
    "plan-2": { plan: "plan 2" },
    "implement-2": same,
    "implement-2-try2": same,
  };
  const run = start(script, [pick("approve"), pick("stop")]);
  assert.throws(run.result, /Stopped at implement: no new commit/);
});

test("tells every later role that the user approved the requirements", () => {
  const run = start(clean(), [pick("approve")]);
  run.result();
  for (const name of ["plan-1", "implement-1", "review-1", "test-1-ux", "report-1"])
    assert.match(
      run.briefOf(name),
      /The user approved this requirements text .*approval [0-9a-f]{8}, which is not a commit/,
    );
});

test("gives the reporter the latest review and every tester's summary", () => {
  const run = start(clean(), [pick("approve")]);
  run.result();
  const brief = run.briefOf("report-1");
  assert.match(brief, /## Latest review\n\n\{"head":"c1","findings":\[\]\}/);
  for (const tester of ["functional", "ux", "regression"])
    assert.ok(brief.includes('{"tester":"' + tester + '","head":"c1","summary":"done"}'));
});

test("keeps approval wording out of the analyst's draft", () => {
  const script = { ...clean(), "interview-1": { requirements: "A1", openQuestions: [] } };
  const run = start(script, [pick("approve")], { requirements: undefined });
  run.result();
  assert.match(run.briefOf("interview-1"), /Leave out any status, approval or revision line/);
});

test("accepts only a commit that is the tip of the reported branch", () => {
  const script = { ...clean(), "implement-1-try2": { head: "c1", branch, summary: "s" } };
  const once: Tip = (head, calls) => (calls === 1 ? "" : head);
  const missing = start(script, [pick("approve")], {}, { tip: once });
  assert.equal(missing.result().head, "c1");
  assert.match(missing.briefOf("implement-1-try2"), /not the tip of branch orchestra/);
  const never = start(script, [pick("approve"), pick("stop")], {}, { tip: () => "" });
  assert.throws(never.result, /Stopped at implement: the reported commit is not the tip/);
  assert.ok(!never.names().includes("review-1"));
});

test("treats a branch still at its starting commit as no new commit", () => {
  const unchanged = { head: "b0", branch, summary: "nothing to do" };
  const script = { ...clean(), "implement-1": unchanged, "implement-1-try2": unchanged };
  const run = start(script, [pick("approve"), pick("stop")]);
  assert.throws(run.result, /Stopped at implement: no new commit/);
  assert.match(run.briefOf("implement-1-try2"), /no new commit/);
  assert.ok(!run.names().includes("review-1"));
});

test("resolves only real commits and refuses unsafe ref names", async () => {
  const root = mkdtempSync(join(tmpdir(), "orchestra-head-"));
  const env = { ...process.env, GIT_AUTHOR_NAME: "T", GIT_AUTHOR_EMAIL: "t@example.invalid" };
  const committer = { GIT_COMMITTER_NAME: "T", GIT_COMMITTER_EMAIL: "t@example.invalid" };
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, env: { ...env, ...committer }, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  writeFileSync(join(root, "a.txt"), "a");
  git("add", "a.txt");
  git("commit", "-q", "-m", "first");
  const head = git("rev-parse", "HEAD").trim();
  assert.match(head, /^[0-9a-f]{40}$/);
  assert.equal(resolveCommit(root, "HEAD"), head);
  assert.equal(resolveCommit(root, "refs/heads/main"), head);
  for (const ref of ["refs/heads/missing", "--upload-pack=x", "main..main", "main x", "", "@{-1}"])
    assert.equal(resolveCommit(root, ref), "");
  assert.equal(resolveCommit(join(root, "nowhere"), "HEAD"), "");
  writeFileSync(join(root, "a.txt"), "b");
  git("commit", "-q", "-am", "second");
  const next = git("rev-parse", "HEAD").trim();
  assert.equal(containsCommit(root, head, "refs/heads/main"), true);
  assert.equal(containsCommit(root, next, head), false);
  assert.equal(containsCommit(root, "HEAD", "refs/heads/main"), false);
  assert.equal(containsCommit(root, head, "--all"), false);
  const states = new Set([workingState(root)]);
  git("update-ref", "refs/remotes/origin/main", head);
  git("config", "branch.main.remote", "origin");
  git("config", "branch.main.merge", "refs/heads/main");
  assert.equal(states.has(workingState(root)), true);
  git("update-ref", "refs/remotes/origin/main", next);
  assert.equal(states.has(workingState(root)), true);
  for (const change of [
    () => writeFileSync(join(root, "a.txt"), "c"),
    () => writeFileSync(join(root, "a.txt"), "d"),
    () => writeFileSync(join(root, "notes.txt"), "1"),
    () => writeFileSync(join(root, "notes.txt"), "2"),
    () => git("add", "notes.txt"),
    () => git("switch", "-q", "-c", "other"),
  ]) {
    change();
    const state = workingState(root);
    assert.equal(states.has(state), false);
    states.add(state);
  }
});

const models = {
  reasoning: { instanceId: "claude", model: "small" },
  coding: { instanceId: "claude", model: "small" },
  testing: { instanceId: "claude", model: "small" },
};

test("passes bound models to agents and keeps unbound roles on the host default", () => {
  const run = start(clean(), [pick("approve")], { models: { coding: models.coding } });
  run.result();
  assert.deepEqual(run.optionsOf("implement-1").model, models.coding);
  assert.equal(run.optionsOf("plan-1").model, undefined);
  assert.equal(run.optionsOf("test-1-ux").model, undefined);
});

test("falls back to the alternate model only for capacity errors", () => {
  const alternate = { instanceId: "codex", model: "other" };
  const bound = { models: { ...models, alternate } };
  const limited = {
    ...clean(),
    "plan-1": Error("429 rate limit exceeded"),
    "plan-1-alt1": { plan: "p" },
  };
  const run = start(limited, [pick("approve")], bound);
  run.result();
  assert.deepEqual(run.optionsOf("plan-1").model, models.reasoning);
  assert.deepEqual(run.optionsOf("plan-1-alt1").model, alternate);
  const crashed = { ...clean(), "plan-1": Error("tool crashed") };
  const broken = start(crashed, [pick("approve"), pick("stop")], bound);
  assert.throws(broken.result, /Stopped at plan: planner failed: tool crashed/);
  assert.ok(!broken.names().includes("plan-1-alt1"));
  assert.equal(broken.asks[1].name, "plan-1-paused");
});

test("stops before asking anything when the project has no commit", () => {
  const run = start(clean(), [], {}, { base: "" });
  assert.throws(run.result, /no commit to start from/);
  assert.deepEqual([run.asks.length, run.names().length], [0, 0]);
});

test("isolates the change in a worktree when a base ref is given", () => {
  const run = start(clean(), [pick("approve")], { baseRef: "main", runtimeMode: "full-access" });
  run.result();
  assert.deepEqual(run.optionsOf("implement-1").workspace, { type: "worktree", baseRef: "main" });
  assert.deepEqual(run.optionsOf("test-1-ux").workspace, { type: "worktree", baseRef: branch });
  for (const name of ["implement-1", "test-1-ux"])
    assert.equal(run.optionsOf(name).runtimeMode, "full-access");
  for (const name of ["plan-1", "review-1", "report-1"])
    assert.equal(run.optionsOf(name).runtimeMode, undefined);
  assert.equal(run.optionsOf("plan-1").workspace, undefined);
  assert.match(run.briefOf("plan-1"), /your folder may be on another branch/);
  assert.match(run.briefOf("review-1"), /Do not switch branches/);
  assert.doesNotMatch(run.briefOf("implement-1"), /your folder may be on another branch/);
});

test("replays a run from any point of its journal without repeating recorded work", () => {
  const script = {
    ...build(1, "c1", [finding]),
    "score-1": { head: "c1", decisions: [{ id: "R1", score: 8, reason: "x" }] },
    ...build(2, "c2"),
    ...tests(1, "c2"),
    ...closing("c2"),
  };
  const first = start(script, [pick("approve")]);
  const outcome = first.result();
  const recorded = [...first.journal];
  assert.ok(recorded.length > first.names().length);
  for (let kept = 0; kept <= recorded.length; kept++) {
    const journal = new Map(recorded.slice(0, kept));
    const answered = [...journal.keys()].some((name) => name.startsWith("confirm-"));
    const remaining = first.names().filter((name) => !journal.has(name));
    const again = start(script, answered ? [] : [pick("approve")], {}, { journal });
    assert.deepEqual(again.result(), outcome);
    assert.deepEqual(again.names(), remaining);
    assert.deepEqual([...journal.keys()], [...first.journal.keys()]);
  }
});

test("counts approval only from the T3 Code app and never from a tool or agent", () => {
  const byTool = { value: { choice: "approve" } };
  const run = start(clean(), [byTool, pick("stop")]);
  assert.throws(run.result, /confirm: approval must be given by the user in the T3 Code app/);
  assert.deepEqual(run.names(), []);
  const later = start(clean(), [byTool, pick("retry"), pick("approve")]);
  assert.equal(later.result().head, "c1");
  assert.match(later.asks[2].name, /^confirm-1-try2-[0-9a-f]{8}$/);
});

test("asks the analyst again when it returns no requirements", () => {
  const script = {
    ...clean(),
    "interview-1": { requirements: " ", openQuestions: [] },
    "interview-1-try2": { requirements: "A1", openQuestions: [] },
  };
  const run = start(script, [pick("approve")], { requirements: undefined });
  run.result();
  assert.match(run.briefOf("interview-1-try2"), /returned no requirements/);
  assert.equal((run.asks[0].options.data as { body: string }).body, "A1");
});

test("accepts only the run branch, and only when it contains the starting commit", () => {
  const elsewhere = { head: "c1", branch: "main", summary: "s" };
  const again = { "implement-1-try2": build(1, "c1")["implement-1"] };
  const moved = start({ ...clean(), "implement-1": elsewhere, ...again }, [pick("approve")]);
  assert.equal(moved.result().branch, branch);
  assert.match(moved.briefOf("implement-1-try2"), /did not work on branch orchestra/);
  const answers = [pick("approve"), pick("stop")];
  const unrelated = start({ ...clean(), ...again }, answers, {}, { contains: false });
  assert.throws(unrelated.result, /does not contain the starting commit/);
  assert.ok(!unrelated.names().includes("review-1"));
});

test("pauses instead of switching models when the implementer fails, and keeps its thread", () => {
  const alternate = { instanceId: "codex", model: "other" };
  const script = {
    ...clean(),
    "implement-1": Error("429 rate limit exceeded"),
    "implement-1-try2": build(1, "c1")["implement-1"],
  };
  const run = start(script, [pick("approve"), pick("retry")], { models: { ...models, alternate } });
  assert.equal(run.result().head, "c1");
  assert.ok(!run.names().includes("implement-1-alt1"));
  assert.equal(run.asks[1].name, "implement-1-paused");
  assert.deepEqual(run.optionsOf("implement-1-try2").thread, { id: "implement-1" });
  assert.match(run.briefOf("implement-1-try2"), /implementer failed: 429 rate limit/);
});

test("gives a tester the alternate model on a capacity error", () => {
  const alternate = { instanceId: "codex", model: "other" };
  const script = {
    ...clean(),
    "test-1-ux": Error("usage limit reached"),
    "test-1-ux-alt1": tested("c1"),
  };
  const run = start(script, [pick("approve")], { models: { ...models, alternate } });
  assert.equal(run.result().head, "c1");
  assert.deepEqual(run.optionsOf("test-1-ux").model, models.testing);
  assert.deepEqual(run.optionsOf("test-1-ux-alt1").model, alternate);
  const crashed = { ...clean(), "test-1-ux": Error("tool crashed") };
  const broken = start(crashed, [pick("approve"), pick("stop")], { models });
  assert.throws(broken.result, /Stopped at test: ux failed: tool crashed/);
});

test("keeps two testers' different defects apart when they pick the same ID", () => {
  const other = { ...bug, title: "Wrong colour" };
  const ids = ["functional:BUG-1", "ux:BUG-1"];
  const script = {
    ...clean(),
    "test-1-functional": tested("c1", [bug]),
    "test-1-ux": tested("c1", [other]),
    "validate-1": {
      head: "c1",
      decisions: ids.map((id) => ({ id, verdict: "invalid", rationale: "r" })),
    },
  };
  const run = start(script, [pick("approve")]);
  run.result();
  assert.match(run.briefOf("validate-1"), /"id":"functional:BUG-1","title":"Crash on empty name"/);
  assert.match(run.briefOf("validate-1"), /"id":"ux:BUG-1","title":"Wrong colour"/);
});

test("drops a rejected result so that it reaches neither the user nor the report", () => {
  const scored = (head: string, score: number) => ({
    head,
    decisions: [{ id: "R1", score, reason: "x" }],
  });
  const rescored = {
    ...build(1, "c1", [finding]),
    "score-1": scored("old", 9),
    "score-1-try2": scored("c1", 3),
    ...tests(1, "c1"),
    ...closing(),
  };
  const run = start(rescored, [pick("approve")]);
  run.result();
  assert.equal(run.briefOf("report-1").split('"gate":"review"').length, 2);
  assert.match(run.briefOf("report-1"), /"score":3/);
  const stale = { head: "old", decisions: both("inconclusive") };
  const unsure = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": stale,
    "validate-1-try2": stale,
  };
  const quiet = start(unsure, [pick("approve"), pick("stop")]);
  assert.throws(quiet.result, /stale or incomplete decisions/);
  assert.deepEqual(
    quiet.asks.map((ask) => ask.options.kind),
    ["scope", "paused"],
  );
});

test("reports only the tested commit and stops when the branch moved", () => {
  const script = {
    ...clean(),
    "report-1": { head: "old", report: "# Old" },
    "report-1-try2": { head: "c1", report: "# Done" },
  };
  const run = start(script, [pick("approve")]);
  assert.equal(run.result().report, "# Done");
  const tip: Tip = (head, calls) => (calls === 1 ? head : "c9");
  const moved = start(clean(), [pick("approve"), pick("stop")], {}, { tip });
  assert.throws(moved.result, /Stopped at report: branch orchestra\/run-1abcdefg moved after/);
  assert.ok(!moved.names().includes("report-1"));
});

test("ends the run when the agents' working time passes the limit", () => {
  const run = start(clean(), [pick("approve")], {}, { minutesPerTick: 100 });
  assert.throws(run.result, RegExp("Stopped at review: run time limit\\. " + located + "c1"));
  assert.deepEqual(run.names(), ["plan-1", "implement-1"]);
  const idle = start(clean(), [pick("approve")], { requirements: "R1 greet" });
  assert.equal(idle.result().head, "c1");
});

test("lets only the user in the T3 Code app retry a step or rule on bug evidence", () => {
  const byTool = (choice: string) => ({ value: { choice } });
  const failed = { ...clean(), "implement-1": Error("tool crashed") };
  const retried = start(failed, [pick("approve"), byTool("retry")]);
  assert.throws(retried.result, /Stopped at implement: implementer failed: tool crashed/);
  assert.deepEqual(retried.names(), ["plan-1", "implement-1"]);
  const unsure = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": { head: "c1", decisions: both("inconclusive") },
  };
  const ruled = start(unsure, [pick("approve"), byTool("invalid"), pick("stop")]);
  assert.throws(ruled.result, /the ruling must be given by the user in the T3 Code app/);
  assert.ok(!ruled.names().includes("report-1"));
});

test("asks the user about bug evidence only for a complete decision list", () => {
  const partial = { head: "c1", decisions: both("inconclusive").slice(0, 1) };
  const script = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": partial,
    "validate-1-try2": partial,
  };
  const run = start(script, [pick("approve"), pick("stop")]);
  assert.throws(run.result, /stale or incomplete decisions\. Undecided issues: functional:BUG-1/);
  assert.deepEqual(
    run.asks.map((ask) => ask.options.kind),
    ["scope", "paused"],
  );
});

test("rejects a tester that reuses one bug ID for two defects", () => {
  const twice = tested("c1", [bug, { ...bug, title: "Other" }]);
  const script = { ...clean(), "test-1-ux": twice, ...retest(2, tested("c1")) };
  const run = start(script, [pick("approve")]);
  assert.equal(run.result().head, "c1");
  assert.match(run.briefOf("test-1-try2-ux"), /duplicate bug IDs from ux/);
  const mixed = tested("c1", [bug, { ...bug, id: "ux:BUG-1", title: "Other" }]);
  const prefixed = { ...clean(), "test-1-ux": mixed, ...retest(2, tested("c1")) };
  const again = start(prefixed, [pick("approve")]);
  again.result();
  assert.match(again.briefOf("test-1-try2-ux"), /duplicate bug IDs from ux/);
});

test("does not count time spent waiting for the user as working time", () => {
  const script = {
    ...build(1, "c1"),
    ...tests(1, "c1", [bug]),
    "validate-1": { head: "c1", decisions: both("inconclusive") },
    ...closing(),
  };
  const answers = [pick("approve"), pick("invalid")];
  const run = start(script, answers, {}, { waitMinutes: 10_000 });
  assert.equal(run.result().head, "c1");
});

test("names the run branch when the first implementation fails", () => {
  const failed = { ...clean(), "implement-1": Error("tool crashed") };
  const run = start(failed, [pick("approve"), pick("stop")]);
  assert.throws(run.result, RegExp("implementer failed: tool crashed\\. Branch " + branch));
});
