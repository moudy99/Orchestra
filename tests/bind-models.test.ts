import assert from "node:assert/strict";
import test from "node:test";
import { fullTeam } from "../src/adapters/template.ts";
import { admitWork, openVisit } from "../src/application/admit-work.ts";
import { recover, recoverBudget } from "../src/application/recover.ts";
import type { Budget } from "../src/domain/budget.ts";
import { createHash } from "node:crypto";
import { resolveModel } from "../src/adapters/t3/models.ts";
import { preflight } from "../src/application/preflight.ts";
import { claim, move, send, type Guards } from "../src/application/dispatch.ts";
import type {
  Dispatcher,
  DispatchRequest,
  Operation,
  OperationStore,
  DispatchOutcome,
} from "../src/application/ports/dispatch.ts";
import { providerFailure } from "../src/adapters/t3/failures.ts";

const subject = { projectId: "P", runId: "R", visitId: "test" };
const budget: Budget = {
  ...subject,
  limits: fullTeam.limits,
  visits: ["test"],
  activeIntervals: [
    { visitId: "test", attemptId: "A", start: 0, end: 10 },
    { visitId: "test", attemptId: "B", start: 5, end: 15 },
    { visitId: "test", attemptId: "C", start: 6, end: 12 },
    { visitId: "test", attemptId: "B", start: 100, end: 110 },
  ],
};
test("parallel tests share one visit, idle waits cost nothing and restart retains charges", () => {
  const view = admitWork(budget, subject, 110, "dispatch");
  assert.equal(view.visitCount, 1);
  assert.equal(view.attemptCount, 3);
  assert.equal(view.runMs, 25);
  assert.equal(view.stepMs, 25);
  assert.deepEqual(recoverBudget(structuredClone(budget), subject, 110), view);
  assert.throws(
    () => admitWork(budget, { ...subject, projectId: "other" }, 110, "dispatch"),
    /scope/,
  );
});
test("visit 100 can work but a 101st opening is refused on replay", () => {
  const visits = Array.from({ length: 99 }, (_, i) => String(i));
  const last = { ...budget, visits, activeIntervals: [] };
  assert.equal(admitWork(last, subject, 0, "open").reason, undefined);
  const { budget: full } = openVisit(last, subject, 0);
  assert.equal(full.visits.length, 100);
  assert.equal(openVisit(full, subject, 0).budget, full);
  for (const saved of [full, structuredClone(full)]) {
    assert.equal(admitWork(saved, subject, 0, "dispatch").reason, undefined);
    assert.equal(
      admitWork(saved, { ...subject, visitId: "next" }, 0, "open").reason,
      "visit-limit",
    );
  }
});
test("fallback cannot reset the step or run clock", () => {
  for (const delta of [-1, 0, 1]) {
    const end = 30 * 60000 + delta;
    const activeIntervals = [{ visitId: "test", attemptId: "A", start: 0, end }];
    const step = { ...budget, activeIntervals };
    const run = {
      ...budget,
      visits: ["old", "test"],
      activeIntervals: [{ visitId: "old", attemptId: "B", start: 0, end: 240 * 60000 + delta }],
    };
    for (const read of [
      recoverBudget,
      (b: Budget, s: typeof subject, n: number) => admitWork(b, s, n, "dispatch"),
    ]) {
      assert.equal(read(step, subject, end).reason, delta < 0 ? undefined : "step-limit");
      assert.equal(
        read(run, subject, 240 * 60000 + delta).reason,
        delta < 0 ? undefined : "run-limit",
      );
    }
  }
});
test("unknown durations require reconciliation and reversed clocks fail closed", () => {
  const live = { ...budget, activeIntervals: [{ visitId: "test", attemptId: "A", start: 5 }] };
  assert.equal(admitWork(live, subject, 9, "dispatch").runMs, 4);
  assert.equal(recoverBudget(live, subject, 9).reason, "reconcile-time");
  assert.throws(() => admitWork(live, subject, 4, "dispatch"), /clock/);
});

const host = {
  instanceId: "local",
  model: "A",
  system: true,
  isolated: true,
  tools: ["read", "edit"],
  options: { effort: ["high"] },
};
const role = {
  projectId: "P",
  roleId: "staff",
  revision: 2,
  agent: "Analyze",
  system: "Judge",
  tools: ["read"],
  defaults: { skills: ["review"], slot: "a" },
  skills: [
    { id: "review", body: "Check changes", tools: ["read"] },
    { id: "verify", body: "Check evidence", tools: [] },
    { id: "unsafe", body: "PRIVATE", tools: ["edit"] },
  ],
};
function check(
  slot = "a",
  skills = ["review"],
  inventory: unknown = [host],
  assignmentId = "score",
) {
  const source = role;
  return preflight({ projectId: "P", assignmentId, slot, skills }, source, {
    resolve: (id) =>
      resolveModel(
        inventory,
        new Map([
          ["a", host],
          ["c", { ...host, model: "C" }],
        ]).get(id),
        { effort: "high" },
      ),
    grantId: "g",
    policy: ["read", "edit"],
    granted: ["read"],
    allowed: () => true,
    digest: (text) => createHash("sha256").update(text).digest("hex"),
  });
}
function binding(...args: Parameters<typeof check>) {
  const result = check(...args);
  assert.ok(result.ok);
  return result.binding;
}
test("Staff overrides pin model and ordered skill bytes independently", () => {
  const before = binding();
  const inventory = [{ ...host, model: "C" }];
  const validation = binding("c", ["verify", "review"], inventory, "validate");
  const reordered = binding("c", ["review", "verify"], inventory, "validate");
  assert.equal(validation.model, "C");
  assert.equal(before.model, "A");
  assert.equal(validation.channel, "system");
  assert.deepEqual(validation.tools, ["read"]);
  assert.deepEqual(reordered.skillDigests, [...validation.skillDigests].reverse());
  assert.notEqual(reordered.promptDigest, validation.promptDigest);
  assert.deepEqual(binding(), before);
  assert.deepEqual(structuredClone(before), before);
  assert.ok(Object.isFrozen(before.skillDigests));
});
test("unverified isolation, missing roles, forbidden skills and unsupported models cannot send", () => {
  for (const run of [1, 2]) {
    assert.equal(check("missing").ok, false);
    assert.equal(check("a", ["missing"]).ok, false);
    assert.equal(check("a", ["unsafe"]).ok, false);
    assert.equal(check("a", [], [{ ...host, isolated: false }]).ok, false);
    assert.equal(check("a", [], [{ ...host, system: false }]).ok, false);
    assert.equal(resolveModel([host], host, { unknown: "PRIVATE" }), undefined);
    assert.equal(resolveModel([host, host], host, {}), undefined);
    assert.equal(resolveModel([{ ...host, secret: "PRIVATE" }], host, {}), undefined);
    const refusal = check("a", ["unsafe"]);
    assert.doesNotMatch(JSON.stringify(refusal), /PRIVATE/);
    assert.deepEqual(structuredClone(refusal), refusal, String(run));
  }
});

const quota = providerFailure({ code: "quota", effect: "none" });
function fixture(outcome: DispatchOutcome = quota, second = outcome) {
  const A = binding();
  const B = { ...A, model: "B" };
  const escalated = { ...A, model: "unsafe", tools: ["read", "edit"] };
  const C = { ...A, instanceId: "remote", model: "C" };
  let row: Operation = {
    ...subject,
    operationKey: "key",
    assignmentId: "score",
    status: "pending",
    route: { current: A, alternates: [A, escalated, B, C, A], inputDigests: ["approved"] },
  };
  const requests: DispatchRequest[] = [];
  let ledger = budget;
  const clock = { now: 110 };
  const begin = (next: Budget) => {
    ledger = next;
    return true;
  };
  const store: OperationStore = {
    get: async () => structuredClone(row),
    finish: async (expected, next, close) => {
      if (expected.status !== row.status || expected.attemptId !== row.attemptId) return false;
      ledger = close(ledger, clock.now);
      row = structuredClone(next);
      return true;
    },
    compareAndSet: async (expected, next) => {
      if (expected.status !== row.status || expected.attemptId !== row.attemptId) return false;
      row = structuredClone(next);
      return true;
    },
  };
  const dispatcher: Dispatcher = {
    lookup: async () => ({ kind: "not-found" }),
    send: async (request) => {
      requests.push(request);
      return requests.length === 1 ? outcome : second;
    },
  };
  const guards = {
    open: () => true,
    granted: (op) => op.route?.current.model !== "B",
    work: () => ({ budget: ledger, now: 110, begin }),
  } satisfies Guards;
  const start = (attemptId: string) =>
    claim(store, guards, "P", "key", { attemptId, token: attemptId, now: 110, durationMs: 10 });
  const invoke = (token: string) =>
    send({ store, dispatcher, guards }, "P", "key", { token, now: 110 });
  return {
    clock,
    store,
    dispatcher,
    requests,
    start,
    invoke,
    guards,
    read: () => structuredClone(row),
  };
}
test("only one fresh attempt on C can succeed A, retaining evidence and stopping on exhaustion", async () => {
  for (const repeat of [1, 2]) {
    const f = fixture();
    await f.start("one");
    await f.invoke("one");
    assert.equal((await f.start("one")).ok, false);
    const winners = await Promise.all([f.start("two"), f.start("three")]);
    assert.equal(winners.filter((x) => x.ok).length, 1, String(repeat));
    assert.equal((await f.invoke("one")).ok, false);
    await f.invoke(f.read().attemptId!);
    assert.deepEqual(
      f.requests.map((r) => r.binding?.model),
      ["A", "C"],
    );
    assert.deepEqual(
      f.requests.map((r) => r.inputDigests),
      [["approved"], ["approved"]],
    );
    assert.equal(f.requests[1].effectKey, f.requests[0].effectKey);
    assert.notEqual(f.requests[1].attemptId, f.requests[0].attemptId);
    assert.equal(f.read().priorAttempts?.[0].failure, "quota");
    assert.deepEqual(await f.start("four"), { ok: false, reason: "capacity-exhausted" });
    assert.equal(f.requests[1].newThread, true);
    assert.equal(admitWork(f.guards.work().budget, subject, 110, "dispatch").attemptCount, 5);
  }
});
test("untrusted text, denial, unknown effect and cancellation never switch providers", async () => {
  for (const outcome of [
    providerFailure({ code: "quota", effect: "unknown" }),
    providerFailure({ code: "permission", effect: "none" }),
    providerFailure({ code: "cancelled", effect: "none" }),
    providerFailure({ message: "quota PRIVATE" }),
    { kind: "rejected", reason: "quota PRIVATE" } as const,
  ]) {
    for (let i = 0; i < 2; i++) {
      const f = fixture(outcome);
      await f.start("one");
      await f.invoke("one");
      const before = f.read();
      assert.equal((await f.start("two")).ok, false);
      assert.equal(f.requests.length, 1);
      assert.deepEqual(f.read(), before);
      assert.doesNotMatch(JSON.stringify(before), /PRIVATE/);
    }
  }
});
test("revoked grants and expired budgets block the actual send", async () => {
  const f = fixture();
  await f.start("one");
  await f.invoke("one");
  await f.start("two");
  f.guards.granted = () => false;
  assert.deepEqual(await f.invoke("two"), { ok: false, reason: "denied" });
  f.guards.granted = () => true;
  f.guards.work = () => ({
    budget: { ...budget, activeIntervals: [{ visitId: "test", attemptId: "one", start: 0 }] },
    now: 1800000,
    begin: () => false,
  });
  assert.deepEqual(await f.invoke("two"), { ok: false, reason: "step-limit" });
  assert.equal(f.requests.length, 1);
});

test("rate limit permits the exact approved input on a new thread without replaying a prior result", async () => {
  const f = fixture(providerFailure({ code: "rate-limit", effect: "none" }), {
    kind: "accepted",
    externalId: "thread-C",
  });
  await f.start("one");
  await f.invoke("one");
  await f.start("two");
  await f.invoke("two");
  const saved = f.read();
  assert.equal(saved.externalId, "thread-C");
  assert.equal(recoverBudget(f.guards.work().budget, subject, 120).reason, "reconcile-time");
  assert.equal(saved.route?.current.instanceId, "remote");
  assert.equal(saved.priorAttempts?.[0].binding?.model, "A");
  assert.equal((await f.start("three")).ok, false);
  assert.deepEqual(f.read(), saved);
  f.clock.now = 130;
  assert.ok(await move(f.store, saved, { ...saved, status: "settled" }));
  assert.equal(recoverBudget(f.guards.work().budget, subject, 2000000).stepMs, 45);
});
test("a lost work reservation blocks disclosure", async () => {
  const f = fixture();
  await f.start("one");
  f.guards.work = () => ({ budget, now: 110, begin: () => false });
  assert.deepEqual(await f.invoke("one"), { ok: false, reason: "lost" });
  assert.equal(f.requests.length, 0);
});

test("missing provider evidence after an interrupted send holds the routed attempt", async () => {
  const f = fixture();
  await f.start("one");
  const claimed = f.read();
  await f.store.compareAndSet(claimed, { ...claimed, status: "sending" });
  for (const now of [121, 122]) {
    if (now === 122)
      f.dispatcher.lookup = async () => ({
        kind: "accepted",
        externalId: "late",
        attemptId: "old",
      });
    const result = await recover(f.store, f.dispatcher, "P", "key", now);
    assert.equal(result.outcome, "paused");
    assert.deepEqual(await f.start("two"), { ok: false, reason: "reconcile" });
  }
  assert.equal(f.requests.length, 0);
});

test("stopped attempts stop charging through a long idle wait", async () => {
  for (const outcome of [
    quota,
    { kind: "unsent" } as const,
    { kind: "result", externalId: "done" } as const,
  ]) {
    const f = fixture(outcome);
    await f.start("one");
    f.clock.now = 115;
    await f.invoke("one");
    const view = recoverBudget(f.guards.work().budget, subject, 2000000);
    assert.equal(view.reason, undefined);
    assert.equal(view.stepMs, 30);
  }
});
test("recovery closes only a confirmed stop and cannot reopen it as a generic claim", async () => {
  const f = fixture({ kind: "uncertain" });
  await f.start("one");
  await f.invoke("one");
  assert.equal(recoverBudget(f.guards.work().budget, subject, 121).reason, "reconcile-time");
  f.clock.now = 125;
  f.dispatcher.lookup = async () => ({ kind: "refused", failure: "quota", attemptId: "one" });
  await recover(f.store, f.dispatcher, "P", "key", 125);
  const saved = f.read();
  assert.equal(recoverBudget(f.guards.work().budget, subject, 2000000).stepMs, 40);
  await assert.rejects(move(f.store, saved, { ...saved, status: "claimed" }), /Backward/);
});

test("recovery holds a routed send without atomic settlement", async () => {
  const f = fixture({ kind: "uncertain" });
  await f.start("one");
  await f.invoke("one");
  delete f.store.finish;
  f.dispatcher.lookup = async () => ({ kind: "result", externalId: "done", attemptId: "one" });
  const before = f.read();
  assert.equal((await recover(f.store, f.dispatcher, "P", "key", 125)).outcome, "paused");
  assert.deepEqual(f.read(), before);
});
test("an invalid closing clock pauses both paths without committing a partial stop", async () => {
  const f = fixture();
  await f.start("one");
  f.clock.now = 109;
  assert.deepEqual(await f.invoke("one"), { ok: false, reason: "reconcile" });
  f.dispatcher.lookup = async () => ({ kind: "refused", failure: "quota", attemptId: "one" });
  assert.equal((await recover(f.store, f.dispatcher, "P", "key", 125)).outcome, "paused");
  assert.equal(f.read().status, "sending");
  f.clock.now = 130;
  assert.equal((await recover(f.store, f.dispatcher, "P", "key", 130)).outcome, "adopted");
  assert.equal(f.requests.length, 1);
});

test("invalid budget at claim or either send guard requires reconciliation", async () => {
  for (const stage of ["pending", "claimed", "sending"]) {
    const f = fixture();
    const read = f.guards.work;
    f.guards.work = () => ({ ...read(), now: f.read().status === stage ? 109 : 110 });
    const claim = await f.start("one");
    const result = claim.ok ? await f.invoke("one") : claim;
    assert.deepEqual(result, { ok: false, reason: "reconcile" });
    assert.equal(f.read().status, stage === "sending" ? "pending" : stage);
    assert.equal(f.requests.length, 0);
    assert.deepEqual(read().budget, budget);
  }
});
