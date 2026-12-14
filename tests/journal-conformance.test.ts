import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { JournalRefused, openJournal } from "../src/adapters/journal/index.ts";
import { judgeOwner } from "../src/application/select-owner.ts";
import { proveJournal } from "./support/owner-contract.ts";

const local = (path: string) => () => openJournal(path, "local@test");
const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const fresh = () => {
  folders.push(mkdtempSync(join(tmpdir(), "orchestra-journal-")));
  return join(folders.at(-1) ?? "", "journal.db");
};

test("the SQLite journal proves every journal capability and nothing more", async () => {
  const capabilities = await proveJournal(local(fresh()));
  assert.deepEqual(capabilities, {
    "conditional-writes": true,
    transactions: true,
    "ordered-scan": true,
    contention: true,
    restart: true,
  });
  const verdict = judgeOwner({
    hostBuild: "offline",
    serverBuild: "offline",
    owner: "local",
    ownerVersion: "0.1.0-dev.0",
    capabilities,
  });
  assert.equal(verdict.verdict, "inconclusive");
  assert.deepEqual(verdict.missing, [
    "cross-run-lease",
    "actor-identity",
    "dispatch-lookup",
    "cancellation",
  ]);
});

test("a consistent backup restores the same journal", async () => {
  const path = fresh();
  await proveJournal(local(path));
  const backup = path + ".bak";
  copyFileSync(path, backup);
  const [original, restored] = [local(path)(), local(backup)()];
  try {
    for (const runId of ["cw", "scan", "restart"]) {
      assert.deepEqual(
        await restored.journal.read("P", runId),
        await original.journal.read("P", runId),
      );
      assert.deepEqual(
        await restored.journal.events("P", runId),
        await original.journal.events("P", runId),
      );
    }
  } finally {
    original.close();
    restored.close();
  }
});

test("a corrupt record is refused instead of decoded", async () => {
  const path = fresh();
  await proveJournal(local(path));
  const raw = new DatabaseSync(path);
  raw.exec(`UPDATE run SET state = '{"runId":"cw"}' WHERE run_id = 'cw'`);
  raw.close();
  const reopened = local(path)();
  try {
    await assert.rejects(reopened.journal.read("P", "cw"), JournalRefused);
  } finally {
    reopened.close();
  }
});
