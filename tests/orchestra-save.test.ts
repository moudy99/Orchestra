import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { runLibraryCommand, type CliEnv } from "../src/adapters/library/cli.ts";
import { nodeFileIo } from "../src/adapters/library/node-io.ts";
import { reviewProposal, saveAsked, saveProposal } from "../src/adapters/library/proposals.ts";
import { edit, starter } from "./support/workflows.ts";

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function space(): CliEnv {
  const base = mkdtempSync(join(tmpdir(), "orchestra-save-"));
  folders.push(base);
  return {
    root: join(base, "data", "orchestrations"),
    proposals: join(base, "data", "proposals"),
    interfaceFolders: [],
    io: nodeFileIo,
    hash: sha256,
    now: () => new Date("2026-12-15T00:00:00.000Z"),
    newWorkflowId: () => "unused",
    starter: () => structuredClone(starter()),
  };
}

async function propose(
  env: ReturnType<typeof space>,
  extra: string[] = [],
  doc: unknown = starter(),
) {
  const path = join(env.root, "..", "draft.json");
  mkdirSync(join(env.root, ".."), { recursive: true });
  writeFileSync(path, JSON.stringify(doc));
  const argv = ["propose", path, "--id", "quick-fix", "--name", " Quick fix ", "--thread", "t-1"];
  const outcome = await runLibraryCommand([...argv, ...extra], env);
  assert.equal(outcome.code, 0, JSON.stringify(outcome.body));
  const { attempt, proposal: file } = outcome.body as { attempt: string; proposal: string };
  return { attempt, file, hex: /([0-9a-f]{64})\.json$/.exec(file)?.[1] ?? "" };
}

const shown = { id: "quick-fix", name: "Quick fix", parent: null };

test("a reviewed proposal repeats the checks and a save creates it under the proposed id once", async () => {
  const env = space();
  const { attempt, hex } = await propose(env);
  const reviewed = reviewProposal(env, attempt, hex);
  assert.ok(reviewed.ok);
  assert.deepEqual(
    { ...reviewed.proposal, document: undefined, attempt: undefined, digest: undefined },
    { ...shown, thread: "t-1", document: undefined, attempt: undefined, digest: undefined },
  );
  const saved = await saveProposal(env, attempt, hex, shown);
  assert.equal(saved.code, 0, JSON.stringify(saved.body));
  assert.deepEqual((saved.body as Record<string, unknown>).id, "quick-fix");
  const again = await saveProposal(env, attempt, hex, shown);
  assert.equal(again.code, 0);
  assert.equal((again.body as Record<string, unknown>).replayed, true);
  const listed = await runLibraryCommand(["list"], env);
  const names = (listed.body as { orchestrations: { id: string; name: string }[] }).orchestrations;
  assert.deepEqual(
    names.map((o) => [o.id, o.name]),
    [["quick-fix", "Quick fix"]],
  );
});

test("an edit proposal publishes the next revision on its parent", async () => {
  const env = space();
  const first = await propose(env);
  await saveProposal(env, first.attempt, first.hex, shown);
  const changed = edit(starter(), (d) => (d.policy = { approval: "follow-thread" }));
  const next = await propose(env, ["--parent", "1"], changed);
  const saved = await saveProposal(env, next.attempt, next.hex, { ...shown, parent: 1 });
  assert.equal(saved.code, 0, JSON.stringify(saved.body));
  assert.equal((saved.body as Record<string, unknown>).revision, 2);
  const stale = await propose(
    env,
    ["--parent", "1"],
    edit(starter(), (d) => {
      d.policy = { approval: "follow-thread" };
      d.limits = { ...d.limits, maxSteps: 50 };
    }),
  );
  const refused = await saveProposal(env, stale.attempt, stale.hex, { ...shown, parent: 1 });
  assert.equal(refused.code, 1);
  assert.equal((refused.body as Record<string, unknown>).reason, "stale-parent");
});

test("a proposal changed after it was filed or shown is never saved", async () => {
  const env = space();
  const { attempt, file, hex } = await propose(env);
  assert.equal((await saveProposal(env, attempt, hex, { ...shown, name: "Other" })).code, 1);
  assert.equal((await saveProposal(env, attempt, hex, { ...shown, parent: 1 })).code, 1);
  const wrongAttempt = "00000000-0000-4000-8000-000000000000";
  assert.equal(reviewProposal(env, wrongAttempt, hex).ok, false);
  assert.equal(reviewProposal(env, "../x", hex).ok, false);
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.document.limits.maxSteps = 7;
  writeFileSync(file, JSON.stringify(stored));
  const tampered = reviewProposal(env, attempt, hex);
  assert.deepEqual(tampered, { ok: false, reason: "The proposal does not match its digest" });
  const listed = await runLibraryCommand(["list"], env);
  assert.deepEqual((listed.body as { orchestrations: unknown[] }).orchestrations, []);
});

test("the save command saves the filed proposal, by its file or its digest, and repeats the document checks", async () => {
  const env = space();
  const { attempt, file, hex } = await propose(env);
  const wrongAttempt = "00000000-0000-4000-8000-000000000000";
  const refused = await saveAsked(env, wrongAttempt, file);
  assert.equal(refused.code, 1);
  assert.equal((refused.body as Record<string, unknown>).reason, "proposal");
  assert.equal((await saveAsked(env, attempt, "not-a-proposal")).code, 1);
  const saved = await saveAsked(env, attempt, file);
  assert.equal(saved.code, 0, JSON.stringify(saved.body));
  assert.deepEqual((saved.body as Record<string, unknown>).id, "quick-fix");
  assert.equal(
    ((await saveAsked(env, attempt, hex)).body as Record<string, unknown>).replayed,
    true,
  );
  const changed = edit(starter(), (d) => (d.policy = { approval: "follow-thread" }));
  const next = await propose(env, ["--parent", "1"], changed);
  const revised = await saveAsked(env, next.attempt, next.file);
  assert.equal((revised.body as Record<string, unknown>).revision, 2);
  const stale = await propose(
    env,
    ["--parent", "1"],
    edit(starter(), (d) => (d.limits = { ...d.limits, maxSteps: 50 })),
  );
  const late = await saveAsked(env, stale.attempt, stale.file);
  assert.equal((late.body as Record<string, unknown>).reason, "stale-parent");
});

test("the save command refuses a taken id, the protected starter and an archived orchestration", async () => {
  const env = space();
  const reason = (outcome: { body: unknown }) => (outcome.body as Record<string, unknown>).reason;
  const first = await propose(env);
  await saveAsked(env, first.attempt, first.file);
  const other = edit(starter(), (d) => (d.limits = { ...d.limits, maxSteps: 60 }));
  const taken = await propose(env, [], other);
  assert.equal(reason(await saveAsked(env, taken.attempt, taken.file)), "id-taken");
  assert.equal((await runLibraryCommand(["archive", "quick-fix"], env)).code, 0);
  const onArchived = await propose(env, ["--parent", "1"], other);
  assert.equal(reason(await saveAsked(env, onArchived.attempt, onArchived.file)), "archived");
  assert.equal((await runLibraryCommand(["seed"], env)).code, 0);
  const path = join(env.root, "..", "draft.json");
  writeFileSync(path, JSON.stringify(other));
  const argv = ["propose", path, "--id", "full-team", "--name", "Full Team", "--thread", "t-1"];
  const onStarter = await runLibraryCommand([...argv, "--parent", "1"], env);
  const filed = onStarter.body as { attempt: string; proposal: string };
  assert.equal(reason(await saveAsked(env, filed.attempt, filed.proposal)), "starter-protected");
});

test("an edit is refused when its name differs from the orchestration it changes", async () => {
  const env = space();
  const first = await propose(env);
  await saveProposal(env, first.attempt, first.hex, shown);
  const path = join(env.root, "..", "draft.json");
  writeFileSync(
    path,
    JSON.stringify(edit(starter(), (d) => (d.policy = { approval: "follow-thread" }))),
  );
  const argv = [
    "propose",
    path,
    "--id",
    "quick-fix",
    "--name",
    "Harmless",
    "--thread",
    "t-1",
    "--parent",
    "1",
  ];
  const proposed = await runLibraryCommand(argv, env);
  assert.equal(proposed.code, 0);
  const { attempt, proposal: file } = proposed.body as { attempt: string; proposal: string };
  const hex = /([0-9a-f]{64})\.json$/.exec(file)?.[1] ?? "";
  const refused = await saveProposal(env, attempt, hex, { ...shown, name: "Harmless", parent: 1 });
  assert.equal((refused.body as Record<string, unknown>).reason, "name-mismatch");
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.name = "Two\nlines";
  writeFileSync(file, JSON.stringify(stored));
  assert.equal(reviewProposal(env, attempt, hex).ok, false);
});

test("a new name is at most 50 characters, and an edit keeps a longer stored name", async () => {
  const env = space();
  const path = join(env.root, "..", "draft.json");
  mkdirSync(join(env.root, ".."), { recursive: true });
  writeFileSync(path, JSON.stringify(starter()));
  const argv = (name: string) => ["propose", path, "--id", "quick-fix", "--name", name];
  const long = "n".repeat(120);
  assert.equal(
    (await runLibraryCommand([...argv("n".repeat(51)), "--thread", "t-1"], env)).code,
    2,
  );
  const edit = await runLibraryCommand([...argv(long), "--thread", "t-1", "--parent", "1"], env);
  assert.equal(edit.code, 0, JSON.stringify(edit.body));
  const { attempt, proposal: file } = edit.body as { attempt: string; proposal: string };
  const hex = /([0-9a-f]{64})\.json$/.exec(file)?.[1] ?? "";
  const reviewed = reviewProposal(env, attempt, hex);
  assert.ok(reviewed.ok && reviewed.proposal.name === long);
});
