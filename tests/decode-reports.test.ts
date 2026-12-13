import assert from "node:assert/strict";
import test from "node:test";
import { decodeReport } from "../src/adapters/contracts/reports.ts";
import type { Report } from "../src/domain/evidence.ts";

const digest = "sha256:" + "a".repeat(64);
const model = { instanceId: "provider", model: "test" };
const common = {
  schemaVersion: 1,
  runId: "run",
  visitId: "visit",
  assignmentId: "staff",
  attemptId: "attempt",
  eventId: "e1",
  snapshotDigest: digest,
  head: "H2",
  parentDigests: [{ id: "artifact", digest }],
  requestedModel: model,
  actualModel: model,
  startedAt: "2026-01-01T00:00:00Z",
  finishedAt: "2026-01-01T00:01:00Z",
  status: "completed",
} as const;
const score = { id: "R1", value: 5.1, reason: "Data loss", evidence: "case1" };
const coverage = [{ id: "C1", outcome: "passed" as const, evidence: "case1" }];
const finding = {
  id: "R1",
  trigger: "rename",
  impact: "overwrites",
  location: "form.ts:1",
  evidence: "case1",
  correction: "check names",
};
const samples = {
  requirements: {
    revision: 1,
    goal: "Rename",
    criteria: [{ id: "C1", expected: "Unique" }],
    assumptions: [],
    exclusions: [],
    unresolved: [],
  },
  plan: {
    scopeDigest: digest,
    expectedParent: "H2",
    tasks: [
      {
        id: "T1",
        paths: ["src/form.ts"],
        predecessors: [],
        criterionIds: ["C1"],
        issueIds: [],
        verification: "test",
        rollback: "restore",
      },
    ],
  },
  implementation: {
    parent: "H1",
    paths: ["src/form.ts"],
    attemptedIds: ["R1"],
    checks: ["case1"],
    risks: [],
  },
  review: { baseline: "H0", findings: [], rechecks: [] },
  scores: { scores: [score] },
  test: { environment: "Windows", checks: ["case1"], coverage, defects: [] },
  bugs: {
    decisions: [
      {
        id: "B1",
        aliases: ["UI-1"],
        reproduction: "rename",
        decision: "valid",
        rationale: "verified",
        evidence: "case1",
      },
    ],
  },
  final: {
    scopeDigest: digest,
    commits: ["H1", "H2"],
    coverage,
    artifacts: [{ id: "report", digest }],
    advisories: [],
    rejectedBugs: [],
    limitations: [],
    usage: null,
  },
} satisfies { [K in Report["kind"]]: Extract<Report, { kind: K }>["payload"] };
function reject(input: unknown, path: string) {
  const result = decodeReport(input);
  assert.equal(result.ok, false);
  assert.equal(result.path, path);
  assert.equal("report" in result, false);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  assert.deepEqual(decodeReport(structuredClone(input)), result);
}
for (const [kind, payload] of Object.entries(samples)) {
  test(kind + " preserves valid evidence and rejects malformed, extra or future fields", () => {
    const report = { ...common, kind, payload };
    assert.deepEqual(decodeReport(JSON.parse(JSON.stringify(report))), { ok: true, report });
    const key = Object.keys(payload)[0];
    reject({ ...report, payload: { ...payload, [key]: undefined } }, "payload." + key);
    reject({ ...report, payload: { ...payload, PRIVATE: "PRIVATE" } }, "payload");
    reject({ ...report, schemaVersion: 2 }, "schemaVersion");
  });
}
test("missing review evidence cannot masquerade as empty findings", () => {
  const input = { ...common, kind: "review", payload: samples.review };
  reject(undefined, "$");
  reject({ ...input, kind: "PRIVATE" }, "kind");
  reject({ ...input, PRIVATE: "PRIVATE" }, "$");
  reject({ ...input, payload: { baseline: "H0", rechecks: [] } }, "payload.findings");
  reject(
    { ...input, payload: { ...samples.review, findings: [finding, finding] } },
    "payload.findings[1].id",
  );
  reject(
    { ...input, parentDigests: [...common.parentDigests, ...common.parentDigests] },
    "parentDigests[1].id",
  );
});

test("a completed report requires an ordered time interval and no hidden authority", () => {
  const report = { ...common, kind: "review", payload: { ...samples.review, findings: [finding] } };
  reject({ ...report, finishedAt: "2025-12-31T23:59:59Z" }, "finishedAt");
  reject({ ...report, status: "running" }, "status");
  reject({ ...report, actualModel: { ...model, token: "PRIVATE" } }, "actualModel");
  reject({ ...report, assignmentId: "../PRIVATE" }, "assignmentId");
  const result = decodeReport(report);
  assert.ok(result.ok);
  assert.deepEqual(decodeReport(JSON.parse(JSON.stringify(result.report))), result);
});
test("invalid scores reject the entire batch and never echo the input", () => {
  const batch = (value: unknown, id = "R2") => ({
    ...common,
    kind: "scores",
    payload: { scores: [score, { ...score, id, value }] },
  });
  for (const value of [0, 5, 5.1, 10]) assert.equal(decodeReport(batch(value)).ok, true);
  for (const value of [-1, 11, Infinity, NaN, "PRIVATE", null])
    reject(batch(value), "payload.scores[1].value");
  reject(batch(8, "R1"), "payload.scores[1].id");
});
test("nested identifiers and dispositions remain strict", () => {
  const task = samples.plan.tasks[0];
  reject(
    {
      ...common,
      kind: "plan",
      payload: { ...samples.plan, tasks: [{ ...task, criterionIds: ["C", "C"] }] },
    },
    "payload.tasks[0].criterionIds[1]",
  );
  reject(
    {
      ...common,
      kind: "bugs",
      payload: { decisions: [{ ...samples.bugs.decisions[0], decision: "PRIVATE" }] },
    },
    "payload.decisions[0].decision",
  );
  reject(
    { ...common, kind: "test", payload: { ...samples.test, coverage: [] } },
    "payload.coverage",
  );
});
