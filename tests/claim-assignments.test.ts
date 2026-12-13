import assert from "node:assert/strict";
import test from "node:test";
import { claim, move, send, type Guards } from "../src/application/dispatch.ts";
import type {
  DispatchOutcome,
  Dispatcher,
  DispatchRequest,
  Lookup,
  Operation,
  OperationStore,
} from "../src/application/ports/dispatch.ts";
import { recover } from "../src/application/recover.ts";

function fixture(
  outcome: () => Promise<DispatchOutcome> = async () => ({
    kind: "accepted",
    externalId: "ext-1",
  }),
) {
  const rows = new Map<string, Operation>();
  const store: OperationStore = {
    get: async (p, key) => {
      await Promise.resolve();
      const row = rows.get(key);
      return row && row.projectId === p ? row : undefined;
    },
    compareAndSet: async (expected, next) => {
      await Promise.resolve();
      const row = rows.get(expected.operationKey);
      if (
        !row ||
        row.projectId !== expected.projectId ||
        row.status !== expected.status ||
        row.claimToken !== expected.claimToken ||
        row.attemptId !== expected.attemptId
      )
        return false;
      rows.set(next.operationKey, next);
      return true;
    },
  };
  const requests: DispatchRequest[] = [];
  let lookup: Lookup = { kind: "not-found" };
  const dispatcher: Dispatcher = {
    send: async (request) => {
      requests.push(request);
      return outcome();
    },
    lookup: async () => lookup,
  };
  rows.set("O1", {
    projectId: "P",
    runId: "R",
    operationKey: "O1",
    visitId: "V1",
    assignmentId: "planner",
    status: "pending",
  });
  let open = true;
  const guards: Guards = { open: () => open, granted: (op) => op.assignmentId === "planner" };
  const lease = (token: string, now = 0) => ({
    token,
    attemptId: "att-" + token,
    now,
    durationMs: 1000,
  });
  return {
    rows,
    store,
    dispatcher,
    requests,
    guards,
    lease,
    setLookup: (value: Lookup) => void (lookup = value),
    close: () => void (open = false),
  };
}

async function claimAndSend(f: ReturnType<typeof fixture>, token: string) {
  const claimed = await claim(f.store, f.guards, "P", "O1", f.lease(token));
  if (!claimed.ok) return claimed;
  return send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
    token,
    now: 0,
  });
}

test("US1 two workers race for O1 and exactly one claims and sends", async () => {
  const f = fixture();
  const results = await Promise.all([claimAndSend(f, "w1"), claimAndSend(f, "w2")]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0].effectKey, "O1");
  const row = f.rows.get("O1");
  assert.equal(row?.status, "acknowledged");
  assert.equal(row?.externalId, "ext-1");
  assert.equal(row?.assignmentId, "planner");
});

test("US2 a disconnect after submission is uncertain and takeover never resends", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture(async () => {
      throw new Error("socket closed");
    });
    const sent = await claimAndSend(f, "w1");
    assert.ok(sent.ok && sent.operation.status === "uncertain");
    f.setLookup({ kind: "uncertain" });
    const takeover = await recover(f.store, f.dispatcher, "P", "O1", 5000);
    assert.equal(takeover.outcome, "paused");
    assert.deepEqual(await claim(f.store, f.guards, "P", "O1", f.lease("w2")), {
      ok: false,
      reason: "not-pending",
    });
    assert.equal(f.requests.length, 1);
    assert.equal(f.rows.get("O1")?.status, "uncertain");
  }
});

test("a known result is adopted from the provider by the original key", async () => {
  const f = fixture(async () => ({ kind: "uncertain" }));
  await claimAndSend(f, "w1");
  f.setLookup({ kind: "result", externalId: "ext-9" });
  const adopted = await recover(f.store, f.dispatcher, "P", "O1", 5000);
  assert.equal(adopted.outcome, "adopted");
  assert.equal(f.rows.get("O1")?.externalId, "ext-9");
  assert.equal(f.requests.length, 1);
});

test("REV-002 an uncertain send that the provider cannot find stays paused, never resent", async () => {
  const f = fixture(async () => ({ kind: "uncertain" }));
  await claimAndSend(f, "w1");
  f.setLookup({ kind: "not-found" });
  assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 5000)).outcome, "paused");
  assert.equal(f.rows.get("O1")?.status, "uncertain");
  assert.deepEqual(await claim(f.store, f.guards, "P", "O1", f.lease("w2", 5000)), {
    ok: false,
    reason: "not-pending",
  });
  assert.equal(f.requests.length, 1);
});

test("REV-001 recovery holds an in-flight send whose lease is still valid", async () => {
  for (const status of ["sending", "uncertain"] as const) {
    const f = fixture();
    f.rows.set("O1", {
      ...f.rows.get("O1")!,
      status,
      attemptId: "att-w1",
      claimToken: "w1",
      claimExpiresAt: 1000,
    });
    f.setLookup({ kind: "not-found" });
    assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 500)).outcome, "held");
    assert.equal(f.rows.get("O1")?.status, status);
    assert.equal(f.requests.length, 0);
  }
});

test("US3 a replaced claim cannot send and its replacement sends exactly once", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture();
    assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1", 0))).ok);
    assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 500)).outcome, "held");
    assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 2000)).outcome, "released");
    assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w2", 2000))).ok);
    assert.deepEqual(
      await send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
        token: "w1",
        now: 2000,
      }),
      {
        ok: false,
        reason: "superseded",
      },
    );
    assert.equal(f.requests.length, 0);
    const replacement = await send(
      { store: f.store, dispatcher: f.dispatcher, guards: f.guards },
      "P",
      "O1",
      { token: "w2", now: 2000 },
    );
    assert.ok(replacement.ok);
    assert.deepEqual(
      f.requests.map((r) => r.attemptId),
      ["att-w2"],
    );
    assert.deepEqual(
      await send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
        token: "w1",
        now: 2000,
      }),
      {
        ok: false,
        reason: "superseded",
      },
    );
    assert.equal(f.requests.length, 1);
  }
});

test("REV-001 a worker whose lease expired cannot send before recovery runs", async () => {
  const f = fixture();
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1", 0))).ok);
  assert.deepEqual(
    await send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
      token: "w1",
      now: 1000,
    }),
    {
      ok: false,
      reason: "superseded",
    },
  );
  assert.equal(f.requests.length, 0);
  assert.equal(f.rows.get("O1")?.status, "claimed");
});

test("REV-002 recovery from an interrupted send releases, adopts or pauses without resending", async () => {
  const lookups: [Lookup, string, string][] = [
    [{ kind: "not-found" }, "released", "pending"],
    [{ kind: "result", externalId: "ext-9" }, "adopted", "acknowledged"],
    [{ kind: "uncertain" }, "paused", "uncertain"],
    [{ kind: "rejected", reason: "quota" }, "adopted", "settled"],
  ];
  for (const [lookup, outcome, status] of lookups) {
    const f = fixture();
    f.rows.set("O1", {
      ...f.rows.get("O1")!,
      status: "sending",
      attemptId: "att-w1",
      claimToken: "w1",
      claimExpiresAt: 1000,
    });
    f.setLookup(lookup);
    assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 5000)).outcome, outcome);
    assert.equal(f.rows.get("O1")?.status, status);
    assert.equal(f.requests.length, 0);
  }
});

test("a closed barrier or missing grant stops claiming and sending", async () => {
  const f = fixture();
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1"))).ok);
  f.close();
  assert.deepEqual(
    await send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
      token: "w1",
      now: 0,
    }),
    {
      ok: false,
      reason: "paused",
    },
  );
  assert.equal(f.requests.length, 0);
  const g = fixture();
  g.rows.set("O1", { ...g.rows.get("O1")!, assignmentId: "intruder" });
  assert.deepEqual(await claim(g.store, g.guards, "P", "O1", g.lease("w1")), {
    ok: false,
    reason: "denied",
  });
});

test("a provider rejection settles without retrying", async () => {
  const f = fixture(async () => ({ kind: "rejected", reason: "quota" }));
  const sent = await claimAndSend(f, "w1");
  assert.ok(sent.ok && sent.operation.status === "settled");
  assert.equal(sent.operation.rejection, "quota");
  assert.equal(
    (await recover(f.store, f.dispatcher, "P", "O1", 9999)).outcome,
    "nothing-to-recover",
  );
  assert.equal(f.requests.length, 1);
});

test("REV-001 a failure proven before submission returns the work to pending with its attempt kept", async () => {
  const f = fixture(async () => ({ kind: "unsent" }));
  const sent = await claimAndSend(f, "w1");
  assert.ok(sent.ok);
  assert.equal(sent.operation.status, "pending");
  assert.deepEqual(sent.operation.priorAttempts, [{ attemptId: "att-w1", status: "sending" }]);
  assert.equal(sent.operation.claimToken, undefined);
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w2"))).ok);
});

test("REV-002 a lease expiring mid-dispatch leads to a resend under the same effect key", async () => {
  const pending: ((o: DispatchOutcome) => void)[] = [];
  const f = fixture(() => new Promise<DispatchOutcome>((resolve) => pending.push(resolve)));
  const dispatched = async (count: number) => {
    while (pending.length < count) await new Promise((resolve) => setImmediate(resolve));
  };
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1", 0))).ok);
  const first = send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
    token: "w1",
    now: 0,
  });
  await dispatched(1);
  f.setLookup({ kind: "not-found" });
  assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 5000)).outcome, "released");
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w2", 5000))).ok);
  pending[0]({ kind: "accepted", externalId: "ext-1" });
  assert.deepEqual(await first, { ok: false, reason: "lost" });
  const second = send({ store: f.store, dispatcher: f.dispatcher, guards: f.guards }, "P", "O1", {
    token: "w2",
    now: 5000,
  });
  await dispatched(2);
  pending[1]({ kind: "accepted", externalId: "ext-1" });
  assert.ok((await second).ok);
  assert.deepEqual(
    f.requests.map((r) => r.effectKey),
    ["O1", "O1"],
    "the provider can deduplicate by the effect key",
  );
  assert.deepEqual(
    f.rows.get("O1")?.priorAttempts?.map((a) => a.attemptId),
    ["att-w1"],
  );
});

test("REV-004 a move cannot change the operation's project or key", async () => {
  const f = fixture();
  const row = f.rows.get("O1")!;
  await assert.rejects(
    move(f.store, row, { ...row, status: "claimed", projectId: "Q" }),
    /identity/,
  );
  await assert.rejects(
    move(f.store, row, { ...row, status: "claimed", operationKey: "O2" }),
    /identity/,
  );
  assert.equal(f.rows.get("O1")?.status, "pending");
});

test("REV-001 a barrier closing between the guard check and the sending write stops dispatch", async () => {
  for (const guard of ["open", "granted"] as const) {
    const f = fixture();
    assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1"))).ok);
    let checks = 0;
    const flipping: Guards = { ...f.guards, [guard]: () => ++checks === 1 };
    const result = await send(
      { store: f.store, dispatcher: f.dispatcher, guards: flipping },
      "P",
      "O1",
      { token: "w1", now: 0 },
    );
    assert.deepEqual(result, { ok: false, reason: guard === "open" ? "paused" : "denied" });
    assert.equal(f.requests.length, 0);
    assert.equal(f.rows.get("O1")?.status, "pending");
  }
});

test("US2 a reopened uncertain operation keeps its subject and disposition after paused recovery", async () => {
  const f = fixture(async () => {
    throw new Error("socket closed");
  });
  const sent = await claimAndSend(f, "w1");
  assert.ok(sent.ok);
  const original = await f.store.get("P", "O1");
  f.setLookup({ kind: "uncertain" });
  assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 5000)).outcome, "paused");
  const reopened = await f.store.get("P", "O1");
  assert.deepEqual(
    {
      status: reopened?.status,
      attemptId: reopened?.attemptId,
      operationKey: reopened?.operationKey,
    },
    { status: "uncertain", attemptId: "att-w1", operationKey: "O1" },
  );
  assert.deepEqual(reopened, original);
  assert.equal(f.requests.length, 1);
  assert.equal(await f.store.get("Q", "O1"), undefined);
});

test("REV-001 a lookup that throws leaves expired work paused as uncertain without resending", async () => {
  for (const status of ["sending", "uncertain"] as const) {
    const f = fixture();
    f.rows.set("O1", {
      ...f.rows.get("O1")!,
      status,
      attemptId: "att-w1",
      claimToken: "w1",
      claimExpiresAt: 1000,
    });
    const failing: Dispatcher = {
      ...f.dispatcher,
      lookup: async () => {
        throw new Error("lookup unavailable");
      },
    };
    assert.equal((await recover(f.store, failing, "P", "O1", 5000)).outcome, "paused");
    assert.equal(f.rows.get("O1")?.status, "uncertain");
    assert.equal(f.requests.length, 0);
  }
});

test("REV-001 a stale writer reusing a claim token cannot overwrite a newer attempt", async () => {
  const f = fixture();
  assert.ok((await claim(f.store, f.guards, "P", "O1", f.lease("w1", 0))).ok);
  const stale = f.rows.get("O1")!;
  f.rows.set("O1", { ...stale, attemptId: "att-new" });
  assert.equal(await move(f.store, stale, { ...stale, status: "sending" }), false);
  assert.equal(f.rows.get("O1")?.attemptId, "att-new");
  assert.equal(f.rows.get("O1")?.status, "claimed");
});

test("statuses only move forward", async () => {
  const f = fixture();
  const row = f.rows.get("O1")!;
  await assert.rejects(move(f.store, row, { ...row, status: "acknowledged" }), /Backward/);
  const uncertain = { ...row, status: "uncertain" as const };
  await assert.rejects(move(f.store, uncertain, { ...row, status: "pending" }), /Backward/);
});

test("REV-001 an expired send the provider cannot find is released in one write", async () => {
  const f = fixture();
  f.rows.set("O1", {
    ...f.rows.get("O1")!,
    status: "sending",
    attemptId: "att-w1",
    claimToken: "w1",
    claimExpiresAt: 1000,
  });
  f.setLookup({ kind: "not-found" });
  const writes: string[] = [];
  const counted = {
    ...f.store,
    compareAndSet: async (
      expected: Parameters<typeof f.store.compareAndSet>[0],
      next: Operation,
    ) => {
      writes.push(expected.status + ">" + next.status);
      return f.store.compareAndSet(expected, next);
    },
  };
  assert.equal((await recover(counted, f.dispatcher, "P", "O1", 5000)).outcome, "released");
  assert.deepEqual(writes, ["sending>pending"]);
});

test("REV-003 a row without a lease expiry is treated as expired", async () => {
  const f = fixture();
  const { claimExpiresAt, ...row } = {
    ...f.rows.get("O1")!,
    status: "claimed" as const,
    attemptId: "att-w1",
    claimToken: "w1",
    claimExpiresAt: 0,
  };
  f.rows.set("O1", row);
  assert.equal((await recover(f.store, f.dispatcher, "P", "O1", 1)).outcome, "released");
});

test("reopened operations show status and references only and are project scoped", async () => {
  const f = fixture();
  await claimAndSend(f, "w1");
  const row = await f.store.get("P", "O1");
  assert.deepEqual(
    { status: row?.status, attemptId: row?.attemptId, externalId: row?.externalId },
    { status: "acknowledged", attemptId: "att-w1", externalId: "ext-1" },
  );
  assert.deepEqual(Object.keys(row ?? {}).sort(), [
    "assignmentId",
    "attemptId",
    "claimExpiresAt",
    "claimToken",
    "externalId",
    "operationKey",
    "projectId",
    "runId",
    "status",
    "visitId",
  ]);
  const leaky = fixture(
    async () =>
      ({
        kind: "accepted",
        externalId: "ext-2",
        token: "secret-token",
        body: "other project",
      }) as DispatchOutcome,
  );
  await claimAndSend(leaky, "w1");
  const stored = JSON.stringify(await leaky.store.get("P", "O1"));
  assert.ok(!stored.includes("secret-token") && !stored.includes("other project"));
  assert.equal(await f.store.get("Q", "O1"), undefined);
  assert.deepEqual(await claim(f.store, f.guards, "Q", "O1", f.lease("w9")), {
    ok: false,
    reason: "not-found",
  });
});
