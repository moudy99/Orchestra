import assert from "node:assert/strict";
import test from "node:test";
import { decodeDelivery } from "../src/adapters/contracts/delivery.ts";
import { classifyResult, type ClassifyTransaction } from "../src/application/classify-result.ts";
import { classifyDelivery, sha256 } from "../src/classify.ts";
import type { Delivery, Dispatch, Prior } from "../src/domain/correlation.ts";

const D = "sha256:" + "d".repeat(64);
const D2 = "sha256:" + "e".repeat(64);
const model = { instanceId: "provider", model: "test" };

function report(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    runId: "run",
    visitId: "visit",
    assignmentId: "staff",
    attemptId: "A2",
    eventId: "E7",
    snapshotDigest: D,
    head: "H2",
    parentDigests: [{ id: "requirements", digest: D }],
    requestedModel: model,
    actualModel: model,
    startedAt: "2026-01-01T00:00:00Z",
    finishedAt: "2026-01-01T00:01:00Z",
    status: "completed",
    kind: "requirements",
    payload: {
      revision: 1,
      goal: "private goal text",
      criteria: [{ id: "c1", expected: "works" }],
      assumptions: [],
      exclusions: [],
      unresolved: [],
    },
    ...overrides,
  };
}

function event(payload: unknown, sourceId = "S1", eventId = "E7", externalRef = "T2") {
  return { protocol: 1, type: "result", sourceId, eventId, externalRef, payload };
}

function delivery(input: unknown): Delivery {
  const decoded = decodeDelivery(input, sha256);
  assert.ok(decoded);
  return decoded;
}

const A2: Dispatch = {
  projectId: "P1",
  sourceId: "S1",
  externalRef: "T2",
  runId: "run",
  visitId: "visit",
  assignmentId: "staff",
  attemptId: "A2",
  head: "H2",
  parentDigests: [{ id: "requirements", digest: D }],
  active: true,
};
const A1: Dispatch = { ...A2, externalRef: "T1", attemptId: "A1", head: "H1", active: false };

function fixture(dispatches: Dispatch[] = [A2, A1]) {
  const records = new Map<string, Prior>();
  const snapshot = JSON.stringify(dispatches);
  const tx: ClassifyTransaction = {
    disposition: (p, s, e) => records.get([p, s, e].join("/")),
    dispatch: (p, s, ref) =>
      dispatches.find((d) => d.projectId === p && d.sourceId === s && d.externalRef === ref),
    record: (p, s, e, prior) => {
      const key = [p, s, e].join("/");
      assert.ok(!records.has(key), "a record is never replaced");
      records.set(key, prior);
    },
  };
  const unchanged = () => assert.equal(JSON.stringify(dispatches), snapshot);
  return { tx, records, unchanged };
}

test("US1 accepts one current result and returns the existing disposition on redelivery", () => {
  const { tx, records, unchanged } = fixture();
  const first = classifyResult(tx, "P1", delivery(event(report())));
  const second = classifyResult(tx, "P1", delivery(event(report())));
  const subject = {
    runId: "run",
    visitId: "visit",
    assignmentId: "staff",
    attemptId: "A2",
    head: "H2",
  };
  assert.equal(first.status, "new");
  assert.deepEqual(first.disposition, { kind: "current", subject });
  assert.deepEqual(first.proposal?.subject, subject);
  assert.equal(first.proposal?.modelVerified, false);
  assert.equal(second.status, "duplicate");
  assert.deepEqual(second.disposition, first.disposition);
  assert.equal(second.proposal, undefined);
  assert.equal(records.size, 1);
  unchanged();
});

test("US2 classifies superseded, wrong-head and wrong-parent replies as stale with no progress", () => {
  const cases = [
    {
      name: "superseded A1",
      input: report({ attemptId: "A1", head: "H1" }),
      ref: "T1",
      reason: "superseded",
    },
    { name: "old head", input: report({ head: "H1" }), ref: "T2", reason: "head" },
    {
      name: "parent digest",
      input: report({ parentDigests: [{ id: "requirements", digest: D2 }] }),
      ref: "T2",
      reason: "parents",
    },
    {
      name: "parent order",
      input: report({
        parentDigests: [
          { id: "b", digest: D },
          { id: "requirements", digest: D },
        ],
      }),
      ref: "T3",
      reason: "parents",
    },
  ];
  for (const c of cases)
    for (let run = 0; run < 2; run++) {
      const { tx, records, unchanged } = fixture([
        A2,
        A1,
        {
          ...A2,
          externalRef: "T3",
          parentDigests: [
            { id: "requirements", digest: D },
            { id: "b", digest: D },
          ],
        },
      ]);
      const result = classifyResult(tx, "P1", delivery(event(c.input, "S1", "E7", c.ref)));
      assert.equal(result.disposition.kind, "stale", c.name);
      assert.equal("reason" in result.disposition && result.disposition.reason, c.reason, c.name);
      assert.equal(result.proposal, undefined, c.name);
      assert.equal(records.size, 1);
      unchanged();
    }
});

test("claims that disagree with the trusted dispatch are unattributed", () => {
  const cases = [
    event(report(), "S1", "E7", "unknown"),
    event(report({ attemptId: "A9" })),
    event(report({ assignmentId: "other" })),
    event(report({ runId: "other-run" })),
    event(report({ eventId: "E8" })),
  ];
  for (const input of cases) {
    const { tx } = fixture();
    const result = classifyResult(tx, "P1", delivery(input));
    assert.deepEqual(result, { status: "new", disposition: { kind: "unattributed" } });
  }
});

test("a display or model name change does not affect correlation", () => {
  const { tx } = fixture();
  const renamed = report({ actualModel: { instanceId: "other", model: "renamed" } });
  const result = classifyResult(tx, "P1", delivery(event(renamed)));
  assert.equal(result.disposition.kind, "current");
  assert.equal(result.proposal?.modelVerified, false);
});

test("projects are isolated for dispatch and dispositions", () => {
  const { tx, records } = fixture();
  classifyResult(tx, "P1", delivery(event(report())));
  const other = classifyResult(tx, "P2", delivery(event(report())));
  assert.deepEqual(other, { status: "new", disposition: { kind: "unattributed" } });
  assert.equal(tx.disposition("P2", "S1", "E7"), undefined);
  assert.equal(tx.disposition("P1", "S1", "E7")?.disposition.kind, "current");
  assert.equal(records.size, 1);
});

test("reopened dispositions keep subject and outcome without payload content", () => {
  const { tx } = fixture();
  const current = classifyResult(tx, "P1", delivery(event(report())));
  const stale = classifyResult(
    tx,
    "P1",
    delivery(event(report({ attemptId: "A1", head: "H1", eventId: "E9" }), "S1", "E9", "T1")),
  );
  assert.deepEqual(tx.disposition("P1", "S1", "E7")?.disposition, current.disposition);
  assert.deepEqual(tx.disposition("P1", "S1", "E9")?.disposition, stale.disposition);
  const stored = JSON.stringify([
    tx.disposition("P1", "S1", "E7"),
    tx.disposition("P1", "S1", "E9"),
  ]);
  assert.ok(!stored.includes("private goal text"));
});

test("US3 isolates sources and never replaces the original on changed redelivery", () => {
  for (let run = 0; run < 2; run++) {
    const { tx, records } = fixture();
    const original = delivery(event(report()));
    classifyResult(tx, "P1", original);
    const otherSource = classifyResult(tx, "P1", delivery(event(report(), "S2")));
    assert.deepEqual(otherSource.disposition, { kind: "unattributed" });
    const changed = delivery(event(report({ finishedAt: "2026-01-01T00:02:00Z" })));
    assert.notEqual(changed.digest, original.digest);
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = classifyResult(tx, "P1", changed);
      assert.equal(result.status, "conflict");
      assert.equal(result.disposition.kind, "current");
      assert.equal(result.proposal, undefined);
    }
    assert.equal(tx.disposition("P1", "S1", "E7")?.digest, original.digest);
    assert.equal(records.size, 1);
  }
});

test("invalid reports are recorded with a safe path and malformed events are refused", () => {
  const { tx, records } = fixture();
  const bad = delivery(event({ ...report(), secret: "token-123" }));
  const first = classifyResult(tx, "P1", bad);
  assert.deepEqual(first.disposition, { kind: "invalid", path: "$" });
  assert.ok(!JSON.stringify(first).includes("token-123"));
  assert.equal(classifyResult(tx, "P1", bad).status, "duplicate");
  assert.equal(records.size, 1);
  assert.equal(decodeDelivery(event(report(), "bad id"), sha256), undefined);
  assert.equal(decodeDelivery({ ...event(report()), extra: 1 }, sha256), undefined);
  assert.equal(decodeDelivery({ ...event(report()), protocol: 2 }, sha256), undefined);
  assert.equal(delivery(event(undefined)).report.ok, false);
  assert.deepEqual(classifyDelivery(tx, "P1", { type: "result" }), { status: "invalid-delivery" });
  assert.equal(records.size, 1);
  assert.equal(classifyDelivery(tx, "P1", event(report(), "S1", "E8")).status, "new");
});

test("REV-001 key order does not change the digest but a changed value does", () => {
  const { tx } = fixture();
  const original = report();
  const reordered = Object.fromEntries(Object.entries(original).reverse());
  assert.equal(classifyResult(tx, "P1", delivery(event(original))).status, "new");
  assert.equal(classifyResult(tx, "P1", delivery(event(reordered))).status, "duplicate");
  const changed = report({ payload: { ...original.payload, revision: 2 } });
  assert.equal(classifyResult(tx, "P1", delivery(event(changed))).status, "conflict");
});

test("an unattributed delivery is not recorded and can be attributed once its dispatch matches", () => {
  const dispatches: Dispatch[] = [];
  const { tx, records } = fixture(dispatches);
  const early = classifyResult(tx, "P1", delivery(event(report())));
  assert.deepEqual(early.disposition, { kind: "unattributed" });
  assert.equal(records.size, 0);
  dispatches.push(A2);
  const late = classifyResult(tx, "P1", delivery(event(report())));
  assert.equal(late.disposition.kind, "current");
  assert.ok(late.proposal);
  const mismatch = classifyResult(
    tx,
    "P1",
    delivery(event(report({ attemptId: "A9", eventId: "E8" }), "S1", "E8")),
  );
  assert.deepEqual(mismatch.disposition, { kind: "unattributed" });
  assert.equal(tx.disposition("P1", "S1", "E8"), undefined);
  dispatches.push({ ...A2, externalRef: "T2", attemptId: "A9" });
  dispatches.splice(0, 1);
  assert.equal(
    classifyResult(
      tx,
      "P1",
      delivery(event(report({ attemptId: "A9", eventId: "E8" }), "S1", "E8")),
    ).disposition.kind,
    "current",
  );
});

test("an invalid report without a matching dispatch is not recorded", () => {
  const { tx, records } = fixture();
  for (const [source, ref] of [
    ["unknown", "T2"],
    ["S1", "unknown"],
  ]) {
    const result = classifyResult(
      tx,
      "P1",
      delivery(event({ ...report(), extra: 1 }, source, "E7", ref)),
    );
    assert.deepEqual(result.disposition, { kind: "invalid", path: "$" });
  }
  assert.equal(records.size, 0);
});

test("numbers that serialize alike in JSON still produce different digests", () => {
  const digest = (text: string) => delivery(JSON.parse(text)).digest;
  const wire = (value: string) =>
    '{"protocol":1,"type":"result","sourceId":"S1","eventId":"E7","externalRef":"T2","payload":{"n":' +
    value +
    "}}";
  assert.notEqual(digest(wire("1e999")), digest(wire("null")));
  assert.notEqual(digest(wire("-0")), digest(wire("0")));
  assert.equal(digest(wire("1e2")), digest(wire("100")));
});
