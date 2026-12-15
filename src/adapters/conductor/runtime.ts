import type { Fields, Op, Runtime } from "../t3/runtime.ts";
import { shapes } from "./shape.ts";

export type Pending = Readonly<{ kind: "agent" | "ask"; name: string; options: Fields }>;

export class Suspended extends Error {
  readonly pending: readonly Pending[];
  constructor(pending: readonly Pending[]) {
    super("The run waits for " + pending.map((item) => item.name).join(", "));
    this.pending = pending;
  }
}

export class Stopped extends Error {}

export type Labels = { title: string; tags: string[] };

export type Recorder = Readonly<{
  has: (name: string) => boolean;
  get: (name: string) => unknown;
  put: (name: string, value: unknown) => unknown;
}>;

function op<A>(make: () => A): Op<A> {
  return { [Symbol.iterator]: () => ({ next: () => ({ done: true as const, value: make() }) }) };
}

export function drain<A>(pending: Op<A>): A {
  const steps = pending[Symbol.iterator]();
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

function settleAll<A>(ops: readonly Op<A>[]): A[] {
  const waiting: Pending[] = [];
  const values = ops.map((item) => {
    try {
      return drain(item);
    } catch (error) {
      if (!(error instanceof Suspended)) throw error;
      waiting.push(...error.pending);
      return undefined as A;
    }
  });
  if (waiting.length > 0) throw new Suspended(waiting);
  return values;
}

export function localRuntime(journal: Recorder, labels: Labels): Runtime {
  const seen = new Set<string>();
  const visit = (name: string) => {
    if (seen.has(name)) throw new Error("Duplicate journal key " + name);
    seen.add(name);
  };
  const awaited = <A>(kind: Pending["kind"], name: string, options: Fields): Op<A> =>
    op(() => {
      visit(name);
      if (journal.has(name)) return journal.get(name) as A;
      throw new Suspended([{ kind, name, options }]);
    });
  return {
    T3: {
      workflow: (name, options, body) => ({ name, options, body }),
      step: (name, _options, effect) =>
        op(() => {
          visit(name);
          if (journal.has(name)) return journal.get(name);
          return journal.put(name, drain(effect as Op<unknown>));
        }),
      agent: { try: (name, options) => awaited("agent", name, options) },
      ask: (name, options) => awaited("ask", name, options),
      title: (text) => op(() => void (labels.title = text)),
      tags: (values) => op(() => void (labels.tags = [...values])),
      subject: () => op(() => undefined),
      stop: (reason) =>
        op((): never => {
          throw new Stopped(reason);
        }),
    },
    Effect: {
      sync: (thunk) => op(thunk),
      fn: (body) => body,
      all: (ops) => op(() => settleAll(ops)),
    },
    Schema: shapes,
    Option: { isNone: (option) => option === undefined || option === null },
  };
}
