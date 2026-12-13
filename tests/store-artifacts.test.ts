import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { renderArtifact } from "../src/adapters/artifacts/markdown.ts";
import { artifactStore, reportFile, sha256 } from "../src/adapters/artifacts/store.ts";
import { decodeReport } from "../src/adapters/contracts/reports.ts";
import {
  openArtifact,
  recoverArtifacts,
  saveArtifact,
  type Artifact,
  type ArtifactDeps,
  type Blobs,
  type Ledger,
} from "../src/application/save-artifact.ts";
import type { Report } from "../src/domain/evidence.ts";

const D = "sha256:" + "d".repeat(64);
const model = { instanceId: "provider", model: "test" };

function plan(visitId: string, goal = "Ship the feature"): Report {
  const decoded = decodeReport({
    schemaVersion: 1,
    runId: "run",
    visitId,
    assignmentId: "planner",
    attemptId: "A1",
    eventId: "E-" + visitId,
    snapshotDigest: D,
    head: "H1",
    parentDigests: [{ id: "requirements", digest: D }],
    requestedModel: model,
    actualModel: model,
    startedAt: "2026-01-01T00:00:00Z",
    finishedAt: "2026-01-01T00:01:00Z",
    status: "completed",
    kind: "plan",
    payload: {
      scopeDigest: D,
      expectedParent: "H1",
      tasks: [
        {
          id: "T1",
          paths: ["src/a.ts"],
          predecessors: [],
          criterionIds: ["c1"],
          issueIds: [],
          verification: goal,
          rollback: "revert",
        },
      ],
    },
  });
  assert.ok(decoded.ok);
  return decoded.report;
}

function memoryLedger() {
  const intents = new Map<string, Artifact>();
  const links = new Map<string, Artifact>();
  let linkCount = 0;
  const ledger: Ledger = {
    intent: (p, r, v, k) => intents.get([p, r, v, k].join("/")),
    reserve: (a) => {
      const key = [a.projectId, a.runId, a.visitId, a.kind].join("/");
      assert.ok(!intents.has(key));
      intents.set(key, a);
    },
    linked: (p, id) => {
      const a = links.get(id);
      return a && a.projectId === p ? a : undefined;
    },
    link: (a) => {
      assert.ok(!links.has(a.artifactId), "linked once");
      links.set(a.artifactId, a);
      linkCount++;
    },
    pending: (p) =>
      [...intents.values()].filter((a) => a.projectId === p && !links.has(a.artifactId)),
  };
  return { ledger, links, count: () => linkCount };
}

function fixture(wrap: (blobs: Blobs) => Blobs = (b) => b, ids = ["art1", "art2", "art3"]) {
  const root = mkdtempSync(join(tmpdir(), "orchestra-artifacts-"));
  const store = artifactStore(root);
  const memory = memoryLedger();
  const queue = [...ids];
  const deps: ArtifactDeps = {
    ledger: memory.ledger,
    blobs: wrap(store),
    newId: () => queue.shift() ?? "extra",
  };
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { root, store, deps, ...memory, cleanup };
}

function failOnce(blobs: Blobs, step: "open1" | "save"): Blobs {
  let opens = 0;
  let failed = false;
  const fail = (now: boolean) => {
    if (now && !failed) {
      failed = true;
      throw new Error("disk failure");
    }
  };
  return {
    open: async (a) => {
      opens++;
      fail(step === "open1" && opens === 1);
      return blobs.open(a);
    },
    save: async (a, files) => {
      fail(step === "save");
      return blobs.save(a, files);
    },
  };
}

test("US1 two planning visits keep separate verified plan.md files", async () => {
  const f = fixture();
  try {
    const v1 = renderArtifact(plan("V1", "first"));
    const v2 = renderArtifact(plan("V2", "second"));
    const first = await saveArtifact(f.deps, "P1", v1);
    const second = await saveArtifact(f.deps, "P1", v2);
    assert.ok(first.ok && second.ok);
    assert.equal(first.status, "linked");
    assert.equal(first.artifact.filename, "plan.md");
    assert.equal(second.artifact.filename, "plan.md");
    const a = await openArtifact(f.deps, "P1", first.artifact.artifactId);
    const b = await openArtifact(f.deps, "P1", second.artifact.artifactId);
    assert.ok(a.ok && b.ok);
    assert.equal(a.markdown, v1.markdown);
    assert.equal(b.markdown, v2.markdown);
    const onDisk = readFileSync(join(f.store.directory(first.artifact), "plan.md"), "utf8");
    assert.equal(sha256(onDisk), first.artifact.digest);
    assert.equal(Buffer.byteLength(onDisk), first.artifact.byteLength);
    assert.notEqual(f.store.directory(first.artifact), f.store.directory(second.artifact));
    assert.equal(f.count(), 2);
  } finally {
    f.cleanup();
  }
});

test("US2 published but unlinked bytes do not count until recovery links them once", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture();
    try {
      const link = f.ledger.link;
      f.ledger.link = () => {
        throw new Error("stopped before linking");
      };
      await assert.rejects(saveArtifact(f.deps, "P1", renderArtifact(plan("V1"))));
      f.ledger.link = link;
      assert.deepEqual(await openArtifact(f.deps, "P1", "art1"), {
        ok: false,
        reason: "not-found",
      });
      assert.deepEqual(await recoverArtifacts(f.deps, "P1"), {
        linked: ["art1"],
        conflict: [],
        missing: [],
      });
      assert.deepEqual(await recoverArtifacts(f.deps, "P1"), {
        linked: [],
        conflict: [],
        missing: [],
      });
      const again = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1")));
      assert.ok(again.ok);
      assert.equal(again.status, "existing");
      assert.equal(f.count(), 1);
      assert.ok((await openArtifact(f.deps, "P1", "art1")).ok);
    } finally {
      f.cleanup();
    }
  }
});

test("a disk failure at each step is an exception and a retry links exactly once", async () => {
  for (const step of ["open1", "save"] as const) {
    const f = fixture((b) => failOnce(b, step));
    try {
      const draft = renderArtifact(plan("V1"));
      await assert.rejects(saveArtifact(f.deps, "P1", draft), /disk failure/);
      assert.equal(f.count(), 0, step);
      const retry = await saveArtifact(f.deps, "P1", draft);
      assert.ok(retry.ok, step);
      assert.equal(retry.artifact.artifactId, "art1", step);
      assert.equal(f.count(), 1, step);
    } finally {
      f.cleanup();
    }
  }
});

test("US3 an interrupted staging folder never counts and a retry publishes the reserved artifact", async () => {
  for (let run = 0; run < 2; run++) {
    let interrupted = false;
    const f = fixture((b) => ({
      open: b.open,
      save: async (a, files) => {
        if (interrupted) return b.save(a, files);
        interrupted = true;
        const staging = f.store.directory(a) + ".staging";
        mkdirSync(staging, { recursive: true });
        writeFileSync(join(staging, reportFile), files.structured.slice(0, 10));
        throw new Error("stopped after staging");
      },
    }));
    try {
      const draft = renderArtifact(plan("V1"));
      await assert.rejects(saveArtifact(f.deps, "P1", draft));
      assert.deepEqual((await recoverArtifacts(f.deps, "P1")).missing, ["art1"]);
      const saved = await saveArtifact(f.deps, "P1", draft);
      assert.ok(saved.ok);
      const dir = f.store.directory(saved.artifact);
      assert.equal(readFileSync(join(dir + ".staging", reportFile), "utf8").length, 10);
      assert.equal(sha256(readFileSync(join(dir, reportFile), "utf8")), draft.structuredDigest);
      assert.equal(sha256(readFileSync(join(dir, "plan.md"), "utf8")), draft.digest);
    } finally {
      f.cleanup();
    }
  }
});

test("US3 different bytes at the reserved location are preserved and never linked", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture((b) => failOnce(b, "save"));
    try {
      const draft = renderArtifact(plan("V1"));
      await assert.rejects(saveArtifact(f.deps, "P1", draft));
      const reserved = f.ledger.intent("P1", "run", "V1", "plan");
      assert.ok(reserved);
      const dir = f.store.directory(reserved);
      mkdirSync(dir, { recursive: true });
      const foreign = "# someone else's plan\r\n";
      writeFileSync(join(dir, "plan.md"), foreign);
      writeFileSync(join(dir, reportFile), "{}");
      assert.deepEqual(await saveArtifact(f.deps, "P1", draft), { ok: false, reason: "conflict" });
      assert.deepEqual((await recoverArtifacts(f.deps, "P1")).conflict, ["art1"]);
      assert.equal(readFileSync(join(dir, "plan.md"), "utf8"), foreign);
      assert.deepEqual(await openArtifact(f.deps, "P1", "art1"), {
        ok: false,
        reason: "not-found",
      });
      assert.equal(f.count(), 0);
    } finally {
      f.cleanup();
    }
  }
});

test("a second draft for the same visit cannot overwrite the first", async () => {
  const f = fixture();
  try {
    const first = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1", "first")));
    const changed = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1", "changed")));
    assert.deepEqual(changed, { ok: false, reason: "conflict" });
    assert.ok(first.ok);
    const opened = await openArtifact(f.deps, "P1", first.artifact.artifactId);
    assert.ok(opened.ok && opened.markdown.includes("first"));
  } finally {
    f.cleanup();
  }
});

test("corrupt or removed files fail integrity instead of opening", async () => {
  const f = fixture();
  try {
    const saved = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1")));
    assert.ok(saved.ok);
    const file = join(f.store.directory(saved.artifact), "plan.md");
    writeFileSync(file, readFileSync(file, "utf8").replace("Plan", "Plam"));
    assert.deepEqual(await openArtifact(f.deps, "P1", "art1"), { ok: false, reason: "integrity" });
    rmSync(file);
    assert.deepEqual(await openArtifact(f.deps, "P1", "art1"), { ok: false, reason: "integrity" });
  } finally {
    f.cleanup();
  }
});

test("reopened records keep the subject without content and stay project scoped", async () => {
  const f = fixture();
  try {
    const saved = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1", "private text")));
    assert.ok(saved.ok);
    const record = f.ledger.linked("P1", "art1");
    assert.deepEqual(
      {
        runId: record?.runId,
        visitId: record?.visitId,
        assignmentId: record?.assignmentId,
        kind: record?.kind,
        parentIds: record?.parentIds,
      },
      {
        runId: "run",
        visitId: "V1",
        assignmentId: "planner",
        kind: "plan",
        parentIds: ["requirements"],
      },
    );
    assert.ok(!JSON.stringify(record).includes("private text"));
    assert.deepEqual(await openArtifact(f.deps, "P2", "art1"), { ok: false, reason: "not-found" });
  } finally {
    f.cleanup();
  }
});

test("unsafe locations and roots inside Git are refused", async () => {
  const f = fixture((b) => b, ["../escape"]);
  try {
    await assert.rejects(
      saveArtifact(f.deps, "P1", renderArtifact(plan("V1"))),
      /Unsafe artifact location/,
    );
    assert.ok(!existsSync(join(f.root, "..", "escape")));
    assert.throws(() => artifactStore(join(process.cwd(), "tmp-artifacts")), /outside Git/);
  } finally {
    f.cleanup();
  }
});

test("rendered Markdown keeps report text inert", () => {
  const draft = renderArtifact(plan("V1", "```\n# Heading <script>alert(1)</script>"));
  const lines = draft.markdown.split("\n");
  assert.equal(lines.filter((line) => line.startsWith("#")).length, 1);
  const fence = lines.find((line) => line.endsWith("json"))?.replace("json", "");
  assert.ok(fence && fence.length >= 4);
  assert.ok(draft.markdown.endsWith(fence + "\n"));
  assert.ok(!draft.markdown.includes("\r"));
  assert.notEqual(draft.digest, draft.structuredDigest);
});

test("REV-001 identifiers are rendered inside the fence even if they contain backticks", () => {
  const report = { ...plan("V1"), runId: "x` # injected" } as Report;
  const lines = renderArtifact(report).markdown.split("\n");
  assert.equal(lines.filter((line) => line.startsWith("#")).length, 1);
  assert.equal(lines[2], "```json");
  assert.ok(lines.indexOf("```", 3) > lines.findIndex((line) => line.includes("injected")));
});

test("REV-003 bytes that fail verification right after writing are an integrity failure", async () => {
  const f = fixture((b) => ({
    open: b.open,
    save: (a, files) => b.save(a, { ...files, markdown: files.markdown + "corrupt" }),
  }));
  try {
    assert.deepEqual(await saveArtifact(f.deps, "P1", renderArtifact(plan("V1"))), {
      ok: false,
      reason: "integrity",
    });
    assert.equal(f.count(), 0);
  } finally {
    f.cleanup();
  }
});

test("REV-001 parallel saves of one artifact publish once without overwriting", async () => {
  const f = fixture();
  try {
    const draft = renderArtifact(plan("V1"));
    const artifact = { ...draft, projectId: "P1", artifactId: "art1" };
    const results = await Promise.all([
      f.store.save(artifact, draft),
      f.store.save(artifact, draft),
    ]);
    assert.deepEqual(results, ["saved", "saved"]);
    assert.equal((await f.store.open(artifact)).status, "match");
    const parent = join(f.store.directory(artifact), "..");
    assert.deepEqual(readdirSync(parent), ["art1"]);
  } finally {
    f.cleanup();
  }
});

test("REV-002 a draft whose digests disagree with its bytes publishes nothing", async () => {
  const f = fixture();
  try {
    const draft = { ...renderArtifact(plan("V1")), digest: "sha256:" + "0".repeat(64) };
    assert.deepEqual(await saveArtifact(f.deps, "P1", draft), { ok: false, reason: "integrity" });
    const reserved = f.ledger.intent("P1", "run", "V1", "plan");
    assert.ok(reserved);
    assert.ok(!existsSync(f.store.directory(reserved)));
    assert.equal(f.count(), 0);
  } finally {
    f.cleanup();
  }
});

test("REV-003 a partial publish of the artifact's own bytes resumes on retry", async () => {
  for (let run = 0; run < 2; run++) {
    const f = fixture((b) => failOnce(b, "save"));
    try {
      const draft = renderArtifact(plan("V1"));
      await assert.rejects(saveArtifact(f.deps, "P1", draft));
      const reserved = f.ledger.intent("P1", "run", "V1", "plan");
      assert.ok(reserved);
      const dir = f.store.directory(reserved);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, reportFile), draft.structured);
      assert.equal((await f.store.open(reserved)).status, "missing");
      const saved = await saveArtifact(f.deps, "P1", draft);
      assert.ok(saved.ok);
      assert.equal(f.count(), 1);
    } finally {
      f.cleanup();
    }
  }
});

test("REV-001 the store reports foreign bytes at the destination as a conflict", async () => {
  const f = fixture();
  try {
    const draft = renderArtifact(plan("V1"));
    const artifact = { ...draft, projectId: "P1", artifactId: "art1" };
    const dir = f.store.directory(artifact);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "plan.md"), "foreign");
    assert.equal(await f.store.save(artifact, draft), "conflict");
    assert.equal(readFileSync(join(dir, "plan.md"), "utf8"), "foreign");
    rmSync(dir, { recursive: true });
    writeFileSync(dir, "a file where the folder belongs");
    assert.equal(await f.store.save(artifact, draft), "conflict");
    assert.equal(readFileSync(dir, "utf8"), "a file where the folder belongs");
  } finally {
    f.cleanup();
  }
});

test("REV-001 re-saving a linked artifact repairs removed bytes and refuses corrupted ones", async () => {
  const f = fixture();
  try {
    const draft = renderArtifact(plan("V1"));
    const saved = await saveArtifact(f.deps, "P1", draft);
    assert.ok(saved.ok);
    const file = join(f.store.directory(saved.artifact), "plan.md");
    rmSync(file);
    assert.deepEqual(await openArtifact(f.deps, "P1", "art1"), { ok: false, reason: "integrity" });
    const repaired = await saveArtifact(f.deps, "P1", draft);
    assert.ok(repaired.ok);
    assert.equal(repaired.status, "existing");
    assert.ok((await openArtifact(f.deps, "P1", "art1")).ok);
    writeFileSync(file, "tampered");
    assert.deepEqual(await saveArtifact(f.deps, "P1", draft), { ok: false, reason: "conflict" });
    assert.equal(readFileSync(file, "utf8"), "tampered");
    assert.equal(f.count(), 1);
  } finally {
    f.cleanup();
  }
});

test("concurrent saves of one draft link it exactly once", async () => {
  const f = fixture();
  try {
    const draft = renderArtifact(plan("V1"));
    const results = await Promise.all([
      saveArtifact(f.deps, "P1", draft),
      saveArtifact(f.deps, "P1", draft),
    ]);
    assert.ok(results.every((r) => r.ok));
    assert.deepEqual(results.map((r) => r.ok && r.status).sort(), ["existing", "linked"]);
    assert.equal(f.count(), 1);
  } finally {
    f.cleanup();
  }
});

test("a file blocking an ancestor folder is a conflict and nothing is created", async () => {
  const f = fixture();
  try {
    const draft = renderArtifact(plan("V1"));
    const artifact = { ...draft, projectId: "P1", artifactId: "art1" };
    mkdirSync(join(f.root, "P1"), { recursive: true });
    writeFileSync(join(f.root, "P1", "run"), "blocking file");
    assert.equal(await f.store.save(artifact, draft), "conflict");
    assert.equal(readFileSync(join(f.root, "P1", "run"), "utf8"), "blocking file");
    assert.deepEqual(readdirSync(join(f.root, "P1")), ["run"]);
  } finally {
    f.cleanup();
  }
});

test("a file blocking the destination or an ancestor is a conflict at the use case", async () => {
  for (const blocker of [
    ["P1", "run"],
    ["P1", "run", "V1", "art1"],
  ]) {
    const f = fixture();
    try {
      const path = join(f.root, ...blocker);
      mkdirSync(join(path, ".."), { recursive: true });
      writeFileSync(path, "blocking file");
      const result = await saveArtifact(f.deps, "P1", renderArtifact(plan("V1")));
      assert.deepEqual(result, { ok: false, reason: "conflict" });
      assert.equal(readFileSync(path, "utf8"), "blocking file");
      const recovered = await recoverArtifacts(f.deps, "P1");
      assert.deepEqual(recovered.linked, []);
      assert.deepEqual([...recovered.conflict, ...recovered.missing], ["art1"]);
      assert.equal(f.count(), 0);
    } finally {
      f.cleanup();
    }
  }
});
