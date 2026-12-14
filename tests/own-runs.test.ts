import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test, { after } from "node:test";
import { JournalRefused, migrations, openJournal } from "../src/adapters/journal/index.ts";
import {
  encodeFrame,
  frameDecoder,
  FrameRefused,
  maxFrameBytes,
} from "../src/adapters/windows/frames.ts";
import { resumeRun } from "../src/application/recover.ts";
import type { Journal } from "../src/application/ports/journal.ts";
import { applyTransition, genesis, prepare, type Transition } from "../src/application/run.ts";
import {
  ownerCapabilities,
  selectOwner,
  type OwnerProof,
} from "../src/application/select-owner.ts";

const ctx = { projectId: "P", actorId: "owner" };
const D = "sha256:" + "d".repeat(64);
const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const fresh = () => {
  folders.push(mkdtempSync(join(tmpdir(), "orchestra-own-")));
  return join(folders.at(-1) ?? "", "journal.db");
};
const owner = (path: string, steps = migrations) => openJournal(path, "local@test", steps);

function open(journal: Journal) {
  const { next, events } = prepare(genesis("P", "R"), [
    { type: "started", cursor: "interview" },
    { type: "counted", counter: "interviews" },
    { type: "asked", question: "Approve scope?" },
  ]);
  const receipt = { ...ctx, requestKey: "open-1", digest: D, runId: "R", version: 1, sequence: 3 };
  return journal.commit(0, next, events, receipt);
}
const answer: Transition = {
  runId: "R",
  expectedVersion: 1,
  requestKey: "approve-1",
  digest: D,
  changes: [
    { type: "answered" },
    { type: "advanced", to: "plan", intents: [{ id: "dispatch-plan-1", kind: "dispatch" }] },
  ],
};

async function answered(path: string) {
  const first = owner(path);
  await open(first.journal);
  assert.equal((await applyTransition(first.journal, ctx, answer)).ok, true);
  const receipt = await first.journal.receipt("P", "owner", "approve-1");
  first.close();
  return receipt;
}

test("US1 US4 restart after a committed answer restores one plan with one owner", async () => {
  const path = fresh();
  const receipt = await answered(path);
  const restarted = owner(path);
  try {
    assert.deepEqual(await restarted.journal.receipt("P", "owner", "approve-1"), receipt);
    const again = await applyTransition(restarted.journal, ctx, answer);
    assert.deepEqual(again, { ok: true, version: 2, sequence: 5, replayed: true });
    const resumed = await resumeRun(restarted.journal, "local@test", "P", "R");
    assert.ok(resumed.ok);
    assert.equal(resumed.state.cursor, "plan");
    assert.deepEqual(resumed.state.counters, { interviews: 1 });
    assert.equal(resumed.state.question, null);
    assert.deepEqual(resumed.pending, [{ id: "dispatch-plan-1", kind: "dispatch" }]);
  } finally {
    restarted.close();
  }
});

test("REV-001 a receipt that disagrees with the committed state is refused", async () => {
  const path = fresh();
  await answered(path);
  const journal = owner(path);
  try {
    const state = await journal.journal.read("P", "R");
    assert.ok(state);
    const { next, events } = prepare(state, [{ type: "settled", intentId: "dispatch-plan-1" }]);
    const receipt = {
      ...ctx,
      requestKey: "settle-1",
      digest: D,
      runId: "R",
      version: 9,
      sequence: 6,
    };
    await assert.rejects(journal.journal.commit(2, next, events, receipt));
    assert.equal(await journal.journal.receipt("P", "owner", "settle-1"), undefined);
    assert.equal((await journal.journal.read("P", "R"))?.version, 2);
  } finally {
    journal.close();
  }
});

test("US1 a run refuses a mid-run switch to another owner", async () => {
  const path = fresh();
  await answered(path);
  const other = openJournal(path, "t3@test");
  try {
    const next = { ...answer, expectedVersion: 2, requestKey: "settle-1" };
    const settle = {
      ...next,
      changes: [{ type: "settled", intentId: "dispatch-plan-1" }] as const,
    };
    await assert.rejects(applyTransition(other.journal, ctx, settle), JournalRefused);
    assert.deepEqual(await resumeRun(other.journal, "t3@test", "P", "R"), {
      ok: false,
      reason: "other-owner",
    });
    assert.equal((await other.journal.read("P", "R"))?.version, 2);
  } finally {
    other.close();
  }
});

const offline = { hostBuild: "0.1.14", serverBuild: "0.1.14", ownerVersion: "0.1.0" };

test("US2 an unproven host keeps live execution disabled and names the capability", () => {
  const t3: OwnerProof = {
    ...offline,
    owner: "t3",
    capabilities: { transactions: false, "cross-run-lease": false, "actor-identity": false },
  };
  const unproved: OwnerProof = { ...offline, owner: "local", capabilities: { restart: true } };
  for (let run = 0; run < 2; run++) {
    const selection = selectOwner([t3, unproved]);
    assert.ok(!selection.live);
    assert.deepEqual(selection.verdicts[0], {
      owner: "t3",
      verdict: "unsupported",
      missing: ["transactions", "cross-run-lease", "actor-identity"],
    });
    assert.equal(selection.verdicts[1].verdict, "inconclusive");
    assert.ok(selection.verdicts[1].missing.includes("actor-identity"));
  }
});

test("US3 each missing capability is named alone and a partial proof never qualifies", () => {
  const all = Object.fromEntries(ownerCapabilities.map((name) => [name, true]));
  const proof = (capabilities: OwnerProof["capabilities"]): OwnerProof => ({
    ...offline,
    owner: "t3",
    capabilities,
  });
  for (const lacking of ["cross-run-lease", "actor-identity"] as const) {
    const selection = selectOwner([proof({ ...all, [lacking]: false })]);
    assert.ok(!selection.live);
    assert.deepEqual(selection.verdicts[0].missing, [lacking]);
  }
  const partial = selectOwner([proof({ ...all, cancellation: undefined })]);
  assert.ok(!partial.live);
  assert.equal(partial.verdicts[0].verdict, "inconclusive");
  assert.equal(selectOwner([{ ...proof(all), serverBuild: " " }]).live, false);
  assert.deepEqual(selectOwner([proof(all)]), { live: true, owner: "t3", ownerVersion: "0.1.0" });
});

test("US5 an interrupted migration or newer schema stops writes and keeps the last state", async () => {
  for (let run = 0; run < 2; run++) {
    const path = fresh();
    const receipt = await answered(path);
    const broken = () => {
      throw new Error("disk removed");
    };
    assert.throws(() => owner(path, [...migrations, broken]), JournalRefused);
    const reopened = owner(path);
    assert.deepEqual(await reopened.journal.receipt("P", "owner", "approve-1"), receipt);
    reopened.close();
    const raw = new DatabaseSync(path);
    raw.exec("PRAGMA user_version = 99");
    raw.close();
    const bytes = readFileSync(path);
    assert.throws(() => owner(path), JournalRefused);
    assert.deepEqual(readFileSync(path), bytes);
  }
});

test("US6 an older snapshot migrates twice and restart finds work without notification", async () => {
  const path = fresh();
  const old = owner(path);
  await open(old.journal);
  await applyTransition(old.journal, ctx, answer);
  old.close();
  const indexed = [
    ...migrations,
    (db: DatabaseSync) => db.exec("CREATE INDEX run_owner ON run(owner)"),
  ];
  for (let run = 0; run < 2; run++) {
    const upgraded = owner(path, indexed);
    const resumed = await resumeRun(upgraded.journal, "local@test", "P", "R");
    assert.ok(resumed.ok);
    assert.deepEqual(resumed.pending, [{ id: "dispatch-plan-1", kind: "dispatch" }]);
    assert.equal((await upgraded.journal.receipt("P", "owner", "approve-1"))?.version, 2);
    upgraded.close();
  }
  const later = owner(path, indexed);
  const extra = { runId: "R", sequence: 6, from: "plan", change: { type: "answered" } } as const;
  const events = async () => [...(await later.journal.events("P", "R")), extra];
  const ahead = { ...later.journal, events };
  assert.equal((await resumeRun(ahead, "local@test", "P", "R")).ok, true);
  later.close();
  const raw = new DatabaseSync(path);
  assert.equal(raw.prepare("PRAGMA user_version").get()?.user_version, 2);
  raw.exec("DELETE FROM event WHERE sequence = 5");
  raw.close();
  const damaged = owner(path, indexed);
  assert.deepEqual(await resumeRun(damaged.journal, "local@test", "P", "R"), {
    ok: false,
    reason: "reconcile",
  });
  damaged.close();
});

test("US9 fragmented and combined frames decode exactly and oversize is refused early", () => {
  const command = { protocol: 1, kind: "command", requestId: "r1" };
  const one = encodeFrame(command);
  const decoder = frameDecoder();
  assert.deepEqual(decoder.push(one.subarray(0, 2)), []);
  assert.deepEqual(decoder.push(one.subarray(2, 7)), []);
  assert.deepEqual(decoder.push(one.subarray(7)), [command]);
  assert.deepEqual(decoder.push(Buffer.concat([one, one])), [command, command]);
  decoder.end();
  const header = Buffer.alloc(4);
  header.writeUInt32LE(maxFrameBytes + 1);
  const oversized = frameDecoder();
  assert.throws(() => oversized.push(header), FrameRefused);
  assert.throws(() => oversized.push(one), /Frame too large/);
  assert.throws(() => oversized.end(), /Frame too large/);
  const malformed = Buffer.from([2, 0, 0, 0, 0xc3, 0x28]);
  assert.throws(() => frameDecoder().push(malformed), FrameRefused);
  const truncated = frameDecoder();
  truncated.push(one.subarray(0, 6));
  assert.throws(() => truncated.end(), FrameRefused);
});
