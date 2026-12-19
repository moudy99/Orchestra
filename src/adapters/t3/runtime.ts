import type { TeamPolicy } from "../../domain/team.ts";

export type Op<A> = Readonly<{ [Symbol.iterator]: () => Iterator<unknown, A> }>;
export type Fields = Readonly<Record<string, unknown>>;
export type Flow<A> = Generator<unknown, A, unknown>;
export type AgentModel = Readonly<{
  instanceId: string;
  model: string;
  options?: readonly Readonly<{ id: string; value: string }>[];
}>;
export type AgentTried =
  | Readonly<{ outcome: "done"; value: unknown; thread: unknown }>
  | Readonly<{ outcome: "failed"; reason: string; thread?: unknown }>;
export type Answer = Readonly<{
  value: Readonly<{ choice: string; reason?: string; answeredBySession?: string }>;
}>;
export type Host = Readonly<{
  read: (ticket: string) => unknown;
  library?: (id: string, revision: number) => unknown;
  commit: (root: string, ref: string) => string;
  contains: (root: string, ancestor: string, ref: string) => boolean;
  state?: (root: string) => string;
  repository?: (root: string) => boolean;
  now: () => number;
}>;
export type Ticket = Readonly<{ ticket: string }>;
export type Payload = Readonly<{
  project: string;
  request: string;
  requirements?: string;
  baseRef?: string;
  runtimeMode?: string;
  models?: Readonly<Record<string, AgentModel>>;
}>;
export type Runtime = Readonly<{
  retryMissingTests?: boolean;
  confirmWriterRetry?: boolean;
  T3: Readonly<{
    workflow: (name: string, options: Fields, body: unknown) => unknown;
    step: (name: string, options: Fields, effect: unknown) => Op<unknown>;
    agent: Readonly<{ try: (name: string, options: Fields) => Op<AgentTried> }>;
    ask: (name: string, options: Fields) => Op<unknown>;
    title: (text: string) => Op<void>;
    tags?: (values: readonly string[]) => Op<void>;
    subject?: (fields: Fields) => Op<void>;
    stop: (reason: string) => Op<never>;
  }>;
  Effect: Readonly<{
    sync: (thunk: () => unknown) => unknown;
    fn: (body: (payload: Ticket, run: Readonly<{ id: string }>) => Flow<unknown>) => unknown;
    all: <A>(ops: readonly Op<A>[], options: Readonly<{ concurrency: number }>) => Op<A[]>;
  }>;
  Schema: Readonly<{
    String: unknown;
    Number: unknown;
    Boolean: unknown;
    Struct: (fields: Fields) => unknown;
    Array: (item: unknown) => unknown;
    Literals: (values: readonly string[]) => unknown;
    Record: (key: unknown, value: unknown) => unknown;
    optional: (schema: unknown) => unknown;
  }>;
  Option: Readonly<{ isNone: (option: unknown) => boolean }>;
}>;
export type TeamDefinition = TeamPolicy &
  Readonly<{
    id: string;
    name: string;
    version: number;
    agents: Readonly<
      Record<string, TeamPolicy["agents"][string] & { name: string; systemPrompt: string }>
    >;
  }>;
