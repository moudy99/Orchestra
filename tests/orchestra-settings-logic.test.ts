import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultStatus,
  editCommand,
  historyOf,
  limitsRows,
  routeRows,
  snapshotSchema,
  visibleOrchestrations,
} from "../extension/interface/orchestra/logic.ts";

const snapshot = snapshotSchema({
  schema: 1,
  orchestrations: [
    {
      id: "full-team",
      name: "Full Team",
      revision: 5,
      starter: true,
      approval: "follow-thread",
      agents: [{ role: "backend", name: "Backend", permission: "writes-code", model: null }],
      route: [
        {
          node: "requirements",
          label: "Requirements",
          kind: "ask",
          agents: [],
          edges: [{ outcome: "accepted", to: "backend" }],
        },
        {
          node: "backend",
          label: "Backend",
          kind: "agent",
          agents: ["backend"],
          edges: [{ outcome: "tests-failed", to: "backend", repeat: "fix", limit: 3 }],
        },
      ],
      limits: { agents: 4 },
      budgets: { tokens: 200000 },
    },
    {
      id: "archived-one",
      name: "Archived one",
      revision: 1,
      archived: true,
      approval: "always",
      agents: [],
    },
    {
      id: "broken-one",
      name: "Broken one",
      revision: 1,
      damaged: true,
      approval: "always",
      agents: [],
    },
  ],
});

test("the list hides archived and damaged entries", () => {
  assert.deepEqual(
    visibleOrchestrations(snapshot).map((item) => item.id),
    ["full-team"],
  );
  assert.deepEqual(visibleOrchestrations(null), []);
});

test("a saved default that is archived or missing falls back to the starter", () => {
  assert.equal(defaultStatus(snapshot, "full-team").ok, true);
  const archived = defaultStatus(snapshot, "archived-one");
  assert.equal(archived.ok, false);
  assert.equal(archived.chosen?.id, "full-team");
  const missing = defaultStatus(snapshot, "gone");
  assert.equal(missing.ok, false);
  assert.equal(defaultStatus(snapshot, null).ok, true);
});

test("route rows carry the agent names and the outcome edges", () => {
  const rows = routeRows(snapshot?.orchestrations[0] ?? null);
  assert.deepEqual(
    rows.map((row) => row.node),
    ["requirements", "backend"],
  );
  assert.deepEqual(rows[1]?.agents, ["Backend"]);
  assert.deepEqual(rows[1]?.edges, [
    { outcome: "tests-failed", to: "backend", repeat: "fix", limit: 3 },
  ]);
  assert.deepEqual(routeRows(null), []);
});

test("limit rows sort and keep their kind", () => {
  const rows = limitsRows(snapshot?.orchestrations[0] ?? null);
  assert.deepEqual(rows, [
    { key: "agents", kind: "limit", value: 4 },
    { key: "tokens", kind: "budget", value: 200000 },
  ]);
});

test("history keeps only runs of that orchestration, newest first", () => {
  const runs = [
    {
      id: "a",
      workflow: "orchestra",
      startedAt: "2026-01-01T00:00:00Z",
      tags: ["orchestration:full-team", "revision:4"],
    },
    {
      id: "b",
      workflow: "orchestra",
      startedAt: "2026-01-03T00:00:00Z",
      tags: ["orchestration:full-team", "revision:5"],
    },
    {
      id: "c",
      workflow: "orchestra",
      startedAt: "2026-01-02T00:00:00Z",
      tags: ["orchestration:other"],
    },
  ];
  assert.deepEqual(
    historyOf(runs, "full-team").map((run) => run.id),
    ["b", "a"],
  );
  assert.deepEqual(
    historyOf(runs, "full-team", 4).map((run) => run.id),
    ["a"],
  );
  assert.deepEqual(historyOf(runs, "nothing"), []);
});

test("the edit command names the orchestration", () => {
  assert.equal(editCommand("full-team"), "/edit-orch full-team");
});
