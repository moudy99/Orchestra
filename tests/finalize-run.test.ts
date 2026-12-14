import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { finalAvailability, renderFinal } from "../src/adapters/artifacts/final-report.ts";
import { artifactStore, sha256 } from "../src/adapters/artifacts/store.ts";
import {
  finalizeRun,
  openFinal,
  type FinalizeDeps,
  type Terminal,
} from "../src/application/finalize.ts";
import type { Intent } from "../src/application/ports/journal.ts";
import {
  openArtifact,
  saveArtifact,
  type Artifact,
  type Draft,
  type Ledger,
} from "../src/application/save-artifact.ts";
import type { Journey } from "../src/application/test-revision.ts";
import type { Claim, CompletionFacts, Proof } from "../src/domain/completion.ts";

const S = "sha256:" + "s".repeat(64);
const claim: Claim = {
  scopeDigest: S,
  commits: ["H1", "H2", "H3"],
  coverage: [],
  artifacts: [],
  advisories: [],
  rejectedBugs: [],
  limitations: ["Windows only", "a `tick`\n# not a heading"],
  usage: { inputTokens: 1, outputTokens: 1 },
};

function draft(visitId: string, assignmentId: string, kind: string): Draft {
  const structured = JSON.stringify({ visitId, assignmentId, kind }) + "\n";
  const markdown = "# " + kind + " " + assignmentId + "\n";
  return {
    runId: "run",
    visitId,
    assignmentId,
    kind,
    parentIds: [],
    filename: kind + ".md",
    structured,
    markdown,
    structuredDigest: sha256(structured),
    digest: sha256(markdown),
    byteLength: markdown.length,
  };
}

function memoryLedger(): Ledger & { finals: () => Artifact[] } {
  const intents = new Map<string, Artifact>();
  const links = new Map<string, Artifact>();
  return {
    intent: (p, r, v, k) => intents.get([p, r, v, k].join("/")),
    reserve: (a) => void intents.set([a.projectId, a.runId, a.visitId, a.kind].join("/"), a),
    linked: (p, id) => (links.get(id)?.projectId === p ? links.get(id) : undefined),
    link: (a) => void links.set(a.artifactId, a),
    pending: (p) =>
      [...intents.values()].filter((a) => a.projectId === p && !links.has(a.artifactId)),
    finals: () => [...links.values()].filter((a) => a.kind === "final"),
  };
}

type Rows = { journey: Journey; terminal?: Terminal; intents: Intent[] };

async function fixture(change: (facts: CompletionFacts) => CompletionFacts = (f) => f) {
  const root = mkdtempSync(join(tmpdir(), "orchestra-final-"));
  const ledger = memoryLedger();
  const store = artifactStore(root);
  let next = 0;
  const artifacts = { ledger, blobs: store, newId: () => "A" + ++next };
  const saved: Record<string, Artifact> = {};
  for (const [visit, member, kind] of [
    ["v2-T1", "T1", "test"],
    ["v2-T2", "T2", "test"],
    ["v2-T3", "T3", "test"],
    ["c", "reviewer", "review"],
    ["q", "staff", "bugs"],
  ] as const) {
    const result = await saveArtifact(artifacts, "P1", draft(visit, member, kind));
    assert.ok(result.ok);
    saved[member] = result.artifact;
  }
  const proof = (member: string): Proof => ({
    id: saved[member]!.artifactId,
    digest: saved[member]!.digest,
  });
  const facts = change({
    runId: "run",
    scopeDigest: S,
    head: "H3",
    commits: ["H1", "H2", "H3"],
    criteria: ["C1", "C2"],
    coverage: { C1: "passed", C2: "passed" },
    members: ["T1", "T2", "T3"],
    reports: { T1: proof("T1"), T2: proof("T2"), T3: proof("T3") },
    accepted: [
      { id: "R1", recheck: proof("reviewer") },
      { id: "D:T1/B1", recheck: proof("staff") },
    ],
    rejected: [{ id: "D:T3/B2", rationale: "present before H0" }],
    advisories: ["Cache the lookup later"],
    switches: [{ assignmentId: "T2", from: "model-a", to: "model-b", reason: "capacity" }],
    unsettled: [],
    usage: null,
  });
  let rows: Rows = {
    journey: {
      runId: "run",
      snapshotId: "S1",
      members: ["T1", "T2", "T3"],
      commitChain: ["H1", "H2", "H3"],
      groupIds: ["run:v1", "run:v2"],
      finalRequest: "H3",
    },
    intents: [],
  };
  let lock: Promise<unknown> = Promise.resolve();
  const deps: FinalizeDeps = {
    transact: (work) => {
      const run = lock.then(async () => {
        const draftRows = structuredClone(rows);
        const result = await work({
          journey: (p, r) => (p === "P1" && r === "run" ? draftRows.journey : undefined),
          terminal: (p, r) => (p === "P1" && r === "run" ? draftRows.terminal : undefined),
          saveTerminal: (_p, terminal) => void (draftRows.terminal = terminal),
          enqueue: (_p, intent) => void draftRows.intents.push(intent),
        });
        rows = draftRows;
        return result;
      });
      lock = run.catch(() => undefined);
      return run;
    },
    facts: async (p, r, head) => (p === "P1" && r === "run" && head === "H3" ? facts : undefined),
    available: finalAvailability(root, ledger.linked),
    render: renderFinal,
    artifacts,
  };
  const remove = (member: string) => {
    const artifact = saved[member]!;
    rmSync(join(store.directory(artifact), artifact.filename));
  };
  const rowsNow = () => structuredClone(rows);
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  const setJourney = (journey: Journey) => void (rows.journey = journey);
  return { root, deps, ledger, store, saved, facts, remove, rows: rowsNow, cleanup, setJourney };
}

test("US4 one final report links each criterion, commit, test, advisory, rejected bug, switch and limitation", async () => {
  const f = await fixture();
  try {
    const done = await finalizeRun(f.deps, "P1", "run", claim);
    assert.equal(done.kind, "completed");
    assert.equal(done.replay, false);
    const opened = await openArtifact(f.deps.artifacts, "P1", done.terminal.report.id);
    assert.ok(opened.ok);
    for (const text of [
      "C1` passed",
      "C2` passed",
      "H1",
      "H2",
      "H3",
      f.saved.T1!.artifactId,
      f.saved.T2!.artifactId,
      f.saved.T3!.artifactId,
      "`R1` rechecked by `" + f.saved.reviewer!.artifactId,
      "`D:T1/B1` rechecked by `" + f.saved.staff!.artifactId,
      "`D:T3/B2` `present before H0`",
      "Cache the lookup later",
      "`T2` `model-a` to `model-b` `capacity`",
      "Windows only",
      "``a `tick` # not a heading``",
      "unknown, not reported by the host",
    ])
      assert.ok(opened.markdown.includes(text), text);
    assert.ok(!opened.markdown.includes("\n# not"));
    const index = JSON.parse(opened.structured);
    assert.equal(index.usage, null);
    assert.deepEqual(index.commits, ["H1", "H2", "H3"]);
    assert.deepEqual(f.rows().intents, [{ id: "complete:H3", kind: "complete" }]);
    const again = await finalizeRun(f.deps, "P1", "run", claim);
    assert.deepEqual(again, { kind: "completed", terminal: done.terminal, replay: true });
    const changed = { ...claim, limitations: ["Linux too"] };
    assert.deepEqual(await finalizeRun(f.deps, "P1", "run", changed), { kind: "conflict" });
    assert.equal(f.rows().intents.length, 1);
    assert.deepEqual(
      f.ledger.finals().map((a) => a.visitId),
      ["final-H3"],
    );
  } finally {
    f.cleanup();
  }
});

const protections: [string, (f: Awaited<ReturnType<typeof fixture>>) => void, string[]][] = [
  ["a removed tester report", (f) => f.remove("T2"), ["report:T2"]],
  ["an altered recheck", (f) => f.remove("staff"), ["recheck:D:T1/B1"]],
];

test("US5 completion pauses without success and names the missing proof, twice from the same start", async () => {
  for (const [name, damage, missing] of protections)
    for (let run = 0; run < 2; run++) {
      const f = await fixture();
      try {
        damage(f);
        const before = f.rows();
        assert.deepEqual(
          await finalizeRun(f.deps, "P1", "run", claim),
          { kind: "paused", missing },
          name,
        );
        assert.deepEqual(
          await finalizeRun(f.deps, "P1", "run", claim),
          { kind: "paused", missing },
          name,
        );
        assert.deepEqual(f.rows(), before);
        assert.equal(f.ledger.finals().length, 0);
      } finally {
        f.cleanup();
      }
    }
});

test("US5 an accepted issue without recheck, an unverified criterion or a false claim pauses", async () => {
  const cases: [(facts: CompletionFacts) => CompletionFacts, Claim, string[]][] = [
    [
      (x) => ({ ...x, accepted: [...x.accepted, { id: "R2", recheck: null }] }),
      claim,
      ["recheck:R2"],
    ],
    [(x) => ({ ...x, coverage: { C1: "passed" } }), claim, ["criterion:C2"]],
    [(x) => ({ ...x, coverage: { ...x.coverage, C1: "failed" } }), claim, ["criterion:C1"]],
    [(x) => ({ ...x, unsettled: ["dispatch:run:v2:T3"] }), claim, ["operation:dispatch:run:v2:T3"]],
    [(x) => x, { ...claim, commits: ["H1", "H2"] }, ["claim:commits"]],
    [(x) => x, { ...claim, scopeDigest: "sha256:" + "0".repeat(64) }, ["claim:scope"]],
  ];
  for (const [change, submitted, missing] of cases) {
    const f = await fixture(change);
    try {
      assert.deepEqual(await finalizeRun(f.deps, "P1", "run", submitted), {
        kind: "paused",
        missing,
      });
      assert.deepEqual(f.rows().intents, []);
      assert.equal(f.rows().terminal, undefined);
    } finally {
      f.cleanup();
    }
  }
});

test("US5 completion before a finalization request holds", async () => {
  const f = await fixture();
  try {
    f.setJourney({ ...f.rows().journey, finalRequest: null });
    assert.deepEqual(await finalizeRun(f.deps, "P1", "run", claim), {
      kind: "held",
      reason: "not-requested",
    });
    assert.deepEqual(await finalizeRun(f.deps, "P1", "other", claim), { kind: "not-found" });
  } finally {
    f.cleanup();
  }
});

test("US6 removing evidence after completion shows it unavailable without changing history", async () => {
  for (let run = 0; run < 2; run++) {
    const f = await fixture();
    try {
      const done = await finalizeRun(f.deps, "P1", "run", claim);
      assert.equal(done.kind, "completed");
      assert.deepEqual(await openFinal(f.deps, "P1", "run"), {
        kind: "completed",
        terminal: done.terminal,
        unavailable: [],
      });
      f.remove("T2");
      const report = f.ledger.finals()[0]!;
      writeFileSync(join(f.store.directory(report), report.filename), "# rewritten\n");
      const expected = {
        kind: "completed",
        terminal: done.terminal,
        unavailable: [report.artifactId, f.saved.T2!.artifactId],
      };
      assert.deepEqual(await openFinal(f.deps, "P1", "run"), expected);
      assert.deepEqual(await finalizeRun(f.deps, "P1", "run", claim), {
        kind: "completed",
        terminal: done.terminal,
        replay: true,
      });
      assert.deepEqual(await openFinal(f.deps, "P1", "run"), expected);
      assert.deepEqual(f.rows().intents, [{ id: "complete:H3", kind: "complete" }]);
      assert.equal(f.ledger.finals().length, 1);
    } finally {
      f.cleanup();
    }
  }
});

test("US4 concurrent finalization shares one report and records one terminal", async () => {
  const f = await fixture();
  try {
    const reordered = Object.fromEntries(Object.entries(claim).reverse()) as Claim;
    const runs = await Promise.all([
      finalizeRun(f.deps, "P1", "run", claim),
      finalizeRun(f.deps, "P1", "run", reordered),
      finalizeRun(f.deps, "P1", "run", { ...claim, limitations: ["Linux too"] }),
    ]);
    const winners = runs[2]!.kind === "completed" ? [2] : [0, 1];
    runs.forEach((r, i) => assert.equal(r.kind, winners.includes(i) ? "completed" : "conflict"));
    const completed = runs.filter((r) => r.kind === "completed");
    assert.equal(completed.filter((r) => !r.replay).length, 1);
    assert.equal(f.ledger.finals().length, 1);
    assert.deepEqual(f.rows().intents, [{ id: "complete:H3", kind: "complete" }]);
  } finally {
    f.cleanup();
  }
});

test("US5 a held commit or a failed save records no terminal, and a crash before commit resumes", async () => {
  const f = await fixture();
  try {
    const journey = f.rows().journey;
    const moved = {
      ...f.deps,
      render: (index: Parameters<typeof renderFinal>[0]) => {
        f.setJourney({ ...journey, finalRequest: "H4" });
        return renderFinal(index);
      },
    };
    assert.deepEqual(await finalizeRun(moved, "P1", "run", claim), {
      kind: "held",
      reason: "stale-head",
    });
    f.setJourney(journey);
    const corrupt = {
      ...f.deps,
      render: (index: Parameters<typeof renderFinal>[0]) => ({
        ...renderFinal({ ...index, head: "H3x" }),
        digest: "sha256:" + "0".repeat(64),
      }),
    };
    assert.deepEqual(await finalizeRun(corrupt, "P1", "run", claim), {
      kind: "held",
      reason: "save-failed",
    });
    assert.equal(f.rows().terminal, undefined);
    assert.deepEqual(f.rows().intents, []);
    let calls = 0;
    const crashing = {
      ...f.deps,
      transact: <T>(work: Parameters<typeof f.deps.transact<T>>[0]) =>
        ++calls === 2 ? Promise.reject(new Error("crash before commit")) : f.deps.transact(work),
    };
    await assert.rejects(finalizeRun(crashing, "P1", "run", claim));
    assert.equal(f.rows().terminal, undefined);
    const resumed = await finalizeRun(f.deps, "P1", "run", claim);
    assert.equal(resumed.kind, "completed");
    assert.equal(resumed.replay, false);
    assert.deepEqual(
      f.ledger.finals().map((a) => a.visitId),
      ["final-H3"],
    );
    assert.equal(resumed.terminal.report.id, f.ledger.finals()[0]!.artifactId);
    assert.deepEqual(f.rows().intents, [{ id: "complete:H3", kind: "complete" }]);
  } finally {
    f.cleanup();
  }
});
