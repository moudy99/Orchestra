import assert from "node:assert/strict";
import { migrateStarter } from "../../src/adapters/migrate-team.ts";
import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { defineOrchestra } from "../../src/adapters/t3/orchestra.ts";
import { freezeRevision, type WorkflowDocument } from "../../src/domain/revision.ts";
import type { Fields, Flow, Op, Runtime } from "../../src/adapters/t3/runtime.ts";

export class Stopped extends Error {}
export const none = Symbol("none");
type Call = { name: string; options: Fields };
type Body = (payload: Record<string, unknown>, run: { id: string }) => Flow<unknown>;

export function op<A>(make: () => A): Op<A> {
  return { [Symbol.iterator]: () => ({ next: () => ({ done: true as const, value: make() }) }) };
}

export function drain<A>(pending: Op<A>): A {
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
  base?: string;
  state?: (root: string) => string;
  repository?: boolean;
}>;

export function harness(script: Record<string, unknown>, answers: unknown[], extras: Extras = {}) {
  const journal = extras.journal ?? new Map<string, unknown>();
  const clock = { at: 0, calls: 0 };
  const seen = new Set<string>();
  const calls: Call[] = [];
  const last = { head: "" };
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
      const value = journal.get(name) as A;
      const written = (value as { value?: { head?: string } } | null)?.value;
      if (name.startsWith("n-implement-") && written?.head) last.head = written.head;
      return value;
    });
  const attempt = (name: string, options: Fields) =>
    once(name, () => {
      calls.push({ name, options });
      if (!(name in script)) throw Error("Unexpected agent " + name);
      const value = script[name];
      const written = (value ?? {}) as { head?: string };
      if (name.startsWith("n-implement-") && written.head) last.head = written.head;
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
  return { rt, calls, asks, labels, journal, clock, last };
}

export function document(): WorkflowDocument {
  return migrateStarter("templates/full-team");
}

export function stored(doc: WorkflowDocument = document()) {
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

export function payload(extra: Record<string, unknown> = {}) {
  return {
    ticket: "t1",
    project: "/p",
    request: "Add a greeting t1",
    orchestration: "wf-1",
    revision: 1,
    requestSha256: sha256("Add a greeting t1").slice(7),
    ...extra,
  };
}

export function start(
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
        const tip = extra.extras?.tip ?? ((value: string) => value);
        return tip(fake.last.head || "b0", fake.clock.calls);
      }
      return extra.extras?.base ?? "b0";
    },
    contains: () => extra.extras?.contains ?? true,
    ...(extra.extras?.state ? { state: extra.extras.state } : {}),
    ...(extra.extras?.repository === undefined
      ? {}
      : { repository: () => extra.extras?.repository === true }),
    now: () => (fake.clock.at += (extra.extras?.minutesPerTick ?? 0) * 60_000),
  };
  const definition = defineOrchestra(fake.rt, host) as unknown as { name: string; body: Body };
  const body = definition.body;
  let stopped: string | undefined;
  let result: unknown;
  try {
    result = drain(body({ ticket: "t1" }, { id: "run-1" }) as unknown as Op<unknown>);
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
    stopped = error.message;
  }
  return { ...fake, stopped, result, definition };
}
