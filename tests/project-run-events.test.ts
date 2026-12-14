import assert from "node:assert/strict";
import test from "node:test";
import { RunSubscriptions } from "../src/adapters/t3/subscriptions.ts";
import type { Change, JournalEvent, RunState } from "../src/application/ports/journal.ts";
import { fold, genesis, prepare } from "../src/application/run.ts";

function history(length: number) {
  const changes: Change[] = [
    { type: "started", cursor: "test" },
    {
      type: "advanced",
      to: "test",
      intents: [
        { id: "functional", kind: "test" },
        { id: "regression", kind: "test" },
      ],
    },
  ];
  while (changes.length < length - 3) changes.push({ type: "counted", counter: "visits" });
  changes.push({ type: "asked", question: "Keep the cache?" });
  changes.push({ type: "counted", counter: "fallbacks" });
  changes.push({ type: "settled", intentId: "regression" });
  return prepare(genesis("P1", "run"), changes).events;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

function journal(length = 42) {
  const events = history(length);
  const at = (sequence: number): RunState => fold(genesis("P1", "run"), events.slice(0, sequence));
  const reads = { snapshots: [] as number[], ranges: [] as string[] };
  let expiredBefore = 0;
  const snapshots: Promise<number>[] = [];
  const source = {
    snapshot: async (p: string, r: string) => {
      const sequence = await (snapshots.shift() ?? Promise.resolve(length));
      reads.snapshots.push(sequence);
      return p === "P1" && r === "run" ? at(sequence) : undefined;
    },
    range: async (_p: string, _r: string, after: number, through: number) => {
      reads.ranges.push(after + ".." + through);
      if (after < expiredBefore) return "expired" as const;
      return events.filter((e) => e.sequence > after && e.sequence <= through);
    },
  };
  const event = (sequence: number): JournalEvent => events[sequence - 1]!;
  const expire = (before: number) => void (expiredBefore = before);
  const nextSnapshot = (sequence: number | Promise<number>) =>
    void snapshots.push(Promise.resolve(sequence));
  return { source, at, event, reads, expire, nextSnapshot };
}

function views(j: ReturnType<typeof journal>, limit = 256) {
  const allowed = new Set(["owner"]);
  const hub = new RunSubscriptions(
    j.source,
    (actor, project) => allowed.has(actor) && project === "P1",
    limit,
  );
  const seen = { chat: [] as RunState[], workflow: [] as RunState[] };
  const chat = hub.subscribe("owner", "P1", "run", (s) => void seen.chat.push(s));
  const workflow = hub.subscribe("owner", "P1", "run", (s) => void seen.workflow.push(s));
  assert.ok(chat && workflow);
  const sequences = () => ({
    chat: seen.chat.map((s) => s.sequence),
    workflow: seen.workflow.map((s) => s.sequence),
  });
  return { hub, seen, chat, workflow, sequences, allowed };
}

test("US7 out-of-order 42 then 41 appear once, in order, with the same revision in every view", async () => {
  const j = journal();
  j.nextSnapshot(40);
  const v = views(j);
  await v.chat.ready;
  await v.hub.deliver("P1", j.event(42));
  await v.hub.deliver("P1", j.event(41));
  await v.hub.deliver("P1", j.event(42));
  assert.deepEqual(v.sequences(), { chat: [40, 42], workflow: [40, 42] });
  assert.deepEqual(v.seen.chat.at(-1), j.at(42));
  assert.deepEqual(v.seen.workflow.at(-1), v.seen.chat.at(-1));
  assert.deepEqual(j.reads.ranges, ["40..41"]);
  assert.equal(v.hub.active(), 1);
  const reopened: RunState[] = [];
  const late = v.hub.subscribe("owner", "P1", "run", (s) => void reopened.push(s));
  assert.deepEqual(reopened, [j.at(42)]);
  assert.deepEqual(j.reads.snapshots, [40]);
  late?.close();
  v.chat.close();
  v.workflow.close();
  assert.equal(v.hub.active(), 0);
});

for (const run of [1, 2])
  test(`US8 a conflicting payload holds later updates until a verified snapshot replaces the view (run ${run})`, async () => {
    const j = journal();
    j.nextSnapshot(40);
    const v = views(j);
    await v.chat.ready;
    await v.hub.deliver("P1", j.event(41));
    const gate = deferred<number>();
    j.nextSnapshot(gate.promise);
    const forged = { ...j.event(41), change: { type: "counted", counter: "forged" } };
    const conflict = v.hub.deliver("P1", forged);
    await new Promise((resolve) => setImmediate(resolve));
    await v.hub.deliver("P1", j.event(42));
    assert.deepEqual(v.sequences(), { chat: [40, 41], workflow: [40, 41] });
    gate.resolve(42);
    await conflict;
    assert.deepEqual(v.sequences(), { chat: [40, 41, 42], workflow: [40, 41, 42] });
    assert.deepEqual(v.seen.chat.at(-1), j.at(42));
    assert.equal(v.seen.chat.at(-1)?.counters.forged, undefined);
  });

for (const run of [1, 2])
  test(`US8 an expired cursor holds the view until a snapshot covers the gap (run ${run})`, async () => {
    const j = journal(44);
    j.nextSnapshot(40);
    const v = views(j);
    await v.chat.ready;
    j.expire(41);
    j.nextSnapshot(40);
    j.nextSnapshot(40);
    await Promise.all([v.hub.deliver("P1", j.event(43)), v.hub.deliver("P1", j.event(44))]);
    assert.deepEqual(v.sequences(), { chat: [40], workflow: [40] });
    assert.deepEqual(j.reads.snapshots, [40, 40, 40]);
    j.nextSnapshot(44);
    await v.hub.refresh("P1", "run");
    assert.deepEqual(v.sequences(), { chat: [40, 44], workflow: [40, 44] });
    assert.deepEqual(v.seen.workflow.at(-1), j.at(44));
    await v.hub.deliver("P1", j.event(43));
    assert.equal(v.seen.chat.length, 2);
  });

for (const run of [1, 2])
  test(`US9 overflow during hydration requests a fresh high-water mark (run ${run})`, async () => {
    const j = journal(48);
    const first = deferred<number>();
    j.nextSnapshot(first.promise);
    j.nextSnapshot(48);
    const v = views(j, 3);
    for (const sequence of [41, 42, 43, 44, 45]) await v.hub.deliver("P1", j.event(sequence));
    first.resolve(40);
    await v.chat.ready;
    assert.deepEqual(j.reads.snapshots, [40, 48]);
    assert.deepEqual(v.sequences(), { chat: [48], workflow: [48] });
    const state = v.seen.chat[0]!;
    assert.equal(state.question, "Keep the cache?");
    assert.deepEqual(state.pending, [{ id: "functional", kind: "test" }]);
    assert.equal(state.cursor, "test");
    assert.deepEqual(state, j.at(48));
  });

test("FR-013 views stay scoped to an authorized observer and reject foreign or token-bearing payloads", async () => {
  const j = journal();
  j.nextSnapshot(40);
  const v = views(j);
  await v.chat.ready;
  assert.equal(
    v.hub.subscribe("stranger", "P1", "run", () => undefined),
    undefined,
  );
  await v.hub.deliver("P1", { ...j.event(41), token: "secret" });
  await v.hub.deliver("P2", j.event(41));
  assert.deepEqual(v.sequences(), { chat: [40], workflow: [40] });
  v.allowed.delete("owner");
  await v.hub.deliver("P1", j.event(41));
  assert.deepEqual(v.sequences(), { chat: [40], workflow: [40] });
  assert.equal(v.hub.active(), 0);
});

test("US8 a held or refreshed view never rewinds to a lagging snapshot", async () => {
  const j = journal(46);
  j.nextSnapshot(40);
  const v = views(j);
  await v.chat.ready;
  for (const sequence of [41, 42, 43, 44, 45]) await v.hub.deliver("P1", j.event(sequence));
  j.nextSnapshot(42);
  j.nextSnapshot(42);
  await v.hub.deliver("P1", { ...j.event(41), change: { type: "counted", counter: "forged" } });
  const published = [40, 41, 42, 43, 44, 45];
  assert.deepEqual(v.sequences(), { chat: published, workflow: published });
  j.nextSnapshot(43);
  j.nextSnapshot(43);
  await v.hub.refresh("P1", "run");
  assert.deepEqual(v.sequences().chat, published);
  j.nextSnapshot(46);
  await v.hub.refresh("P1", "run");
  assert.deepEqual(v.sequences().chat, [...published, 46]);
  assert.deepEqual(v.seen.chat.at(-1), j.at(46));
});
