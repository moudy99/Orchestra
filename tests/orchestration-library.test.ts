import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { librarySnapshotSchema } from "../src/adapters/contracts/library.ts";
import { runLibraryCommand, type CliEnv } from "../src/adapters/library/cli.ts";
import { fileLibraryStore } from "../src/adapters/library/file-store.ts";
import { newWorkflowId } from "../src/adapters/library/ids.ts";
import { libraryLock, lockAddress } from "../src/adapters/library/lock.ts";
import { nodeFileIo } from "../src/adapters/library/node-io.ts";
import { compareWithV1 } from "../src/adapters/migrate-team.ts";
import { compileWorkflow } from "../src/application/compile-workflow.ts";
import {
  createWorkflow,
  duplicateWorkflow,
  installStarter,
  publishRevision,
} from "../src/application/library.ts";
import { parseTeam } from "../src/adapters/team-schema.ts";
import { edit, node, starter } from "./support/workflows.ts";

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

const context = { projectId: "local", actorId: "orchestra-lib" };
const at = "2026-12-15T00:00:00.000Z";

function folder() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-library-"));
  folders.push(base);
  return base;
}

function env(base: string, extra: Partial<CliEnv> = {}): CliEnv {
  return {
    root: join(base, "data", "orchestrations"),
    proposals: join(base, "data", "proposals"),
    interfaceFolders: [],
    io: nodeFileIo,
    hash: sha256,
    now: () => new Date(at),
    newWorkflowId: () => "orch-proposed",
    starter: () => structuredClone(starter()),
    ...extra,
  };
}

function deps(space: CliEnv, newWorkflowId = () => "orch-proposed") {
  return {
    store: fileLibraryStore(space.root, nodeFileIo),
    hash: sha256,
    newWorkflowId,
    now: () => at,
  };
}

async function run(space: CliEnv, ...argv: string[]) {
  return runLibraryCommand(argv, space);
}

function body(outcome: Awaited<ReturnType<typeof run>>) {
  return outcome.body as Record<string, unknown>;
}

function documentFile(base: string, value: unknown) {
  const path = join(base, "document.json");
  writeFileSync(path, JSON.stringify(value));
  return path;
}

function link(target: string, path: string) {
  symlinkSync(target, path, process.platform === "win32" ? "junction" : "dir");
}

test("US1 a missing library reads as empty and a saved orchestration lists under its own id", async () => {
  const base = folder();
  const space = env(base);
  const empty = await run(space, "list");
  assert.equal(empty.code, 0);
  assert.deepEqual(body(empty).orchestrations, []);
  const created = await createWorkflow(deps(space), context, "Mine", starter());
  assert.ok(created.ok);
  const listed = await run(space, "list");
  assert.deepEqual(body(listed).orchestrations, [
    {
      id: "orch-proposed",
      name: "Mine",
      revision: 1,
      archived: false,
      starter: false,
      damaged: false,
      updatedAt: at,
    },
  ]);
});

test("US2 two saves from the same parent: the first wins and the second names the change", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  const created = await createWorkflow(library, context, "Mine", starter());
  assert.ok(created.ok);
  const first = edit(starter(), (d) => (node(d, "report").label = "Final report"));
  const second = edit(starter(), (d) => (node(d, "plan").label = "Work plan"));
  const won = await publishRevision(library, context, {
    workflowId: "orch-proposed",
    expectedParent: 1,
    document: first,
  });
  assert.ok(won.ok);
  const lost = await publishRevision(library, context, {
    workflowId: "orch-proposed",
    expectedParent: 1,
    document: second,
  });
  assert.equal(lost.ok, false);
  assert.equal(!lost.ok && lost.reason, "stale-parent");
  assert.deepEqual(!lost.ok && lost.current, {
    revision: 2,
    changes: ["/nodes/2", "/nodes/8"],
  });
});

test("US3 a redirected library folder or a linked index is refused", async (t) => {
  const base = folder();
  const elsewhere = join(base, "elsewhere");
  mkdirSync(elsewhere);
  const redirected = env(base);
  mkdirSync(join(base, "data"));
  link(elsewhere, redirected.root);
  const refused = await run(redirected, "list");
  assert.equal(refused.code, 1);
  assert.equal(body(refused).reason, "refused");

  const linked = folder();
  const space = env(linked);
  mkdirSync(space.root, { recursive: true });
  writeFileSync(join(linked, "target.json"), '{"version":0,"entries":[],"revisions":[]}');
  const indexLink = join(space.root, "library.json");
  try {
    symlinkSync(
      join(linked, "target.json"),
      indexLink,
      process.platform === "win32" ? "file" : undefined,
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
    t.skip("file symlinks need Developer Mode on Windows");
    return;
  }
  const linkedIndex = await run(space, "list");
  assert.equal(linkedIndex.code, 1);
  assert.equal(body(linkedIndex).reason, "refused");
});

test("US4 a revision that no longer matches its digest is listed as damaged and cannot run", async () => {
  const base = folder();
  const space = env(base);
  assert.equal((await run(space, "seed")).code, 0);
  const file = join(space.root, "library.json");
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.revisions[0].executionDigest = "sha256:" + "0".repeat(64);
  writeFileSync(file, JSON.stringify(stored));
  const listed = await run(space, "list");
  assert.deepEqual(
    (body(listed).orchestrations as { id: string; damaged: boolean }[]).map((entry) => [
      entry.id,
      entry.damaged,
    ]),
    [["full-team", true]],
  );
  const shown = await run(space, "show", "full-team");
  assert.equal(shown.code, 0);
  assert.equal(body(shown).damaged, true);
  const runnable = await run(space, "show", "full-team", "--runnable", "true");
  assert.equal(runnable.code, 1);
  assert.equal(body(runnable).reason, "damaged");
});

test("US5 check names an uncounted return, a step with no exit and an approval it cannot reach", async () => {
  const base = folder();
  const space = env(base);
  const loop = documentFile(
    base,
    edit(
      starter(),
      (d) => delete node(d, "validate").edges.find((e) => e.outcome === "fix")!.repeat,
    ),
  );
  const uncounted = await run(space, "check", loop);
  assert.equal(uncounted.code, 1);
  assert.deepEqual(
    (body(uncounted).diagnostics as { code: string }[]).map((d) => d.code),
    ["uncounted-return"],
  );
  const stuck = documentFile(
    base,
    edit(starter(), (d) => (node(d, "implement").edges[0].to = "implement")),
  );
  const noExit = await run(space, "check", stuck);
  assert.equal(noExit.code, 1);
  assert.ok(
    (body(noExit).diagnostics as { code: string }[]).some((d) => d.code === "no-exit"),
    JSON.stringify(body(noExit)),
  );
  const ungated = documentFile(
    base,
    edit(starter(), (d) => {
      d.nodes = d.nodes.filter((n) => n.id !== "confirm");
      node(d, "interview").edges = [{ outcome: "draft", to: "plan" }];
      node(d, "plan").assignments[0].inputs = [];
    }),
  );
  const missing = await run(space, "check", ungated);
  assert.equal(missing.code, 1);
  assert.deepEqual(
    (body(missing).diagnostics as { code: string }[]).map((d) => d.code),
    ["missing-approval", "unapproved-writer"],
  );
});

test("US6 check refuses a prompt that carries something that looks like a credential", async () => {
  const base = folder();
  const space = env(base);
  const secret = "sk-" + "a".repeat(32);
  const index = starter().assets.findIndex((asset) => asset.id === "staff/system");
  const path = documentFile(
    base,
    edit(starter(), (d) => (d.assets[index].text += "\nKey " + secret)),
  );
  const refused = await run(space, "check", path);
  assert.equal(refused.code, 1);
  assert.equal(body(refused).reason, "credential-material");
  assert.deepEqual(body(refused).diagnostics, [
    {
      path: "/assets/" + index,
      message: "This text appears to contain a credential.",
      code: "credential-material",
    },
  ]);
  assert.ok(!JSON.stringify(body(refused)).includes(secret));
});

test("US7 the snapshot reaches only built interfaces and validates against its schema", async () => {
  const base = folder();
  const built = join(base, "interface", "0.1.16");
  const bare = join(base, "interface", "stale");
  mkdirSync(built, { recursive: true });
  mkdirSync(bare, { recursive: true });
  writeFileSync(join(built, "orchestra-interface.json"), "{}");
  const space = env(base, { interfaceFolders: [built, bare, join(base, "missing")] });
  const seeded = await run(space, "seed");
  assert.equal(seeded.code, 0);
  assert.deepEqual(body(seeded).published, [join(built, "orchestra", "library.json")]);
  const published = JSON.parse(readFileSync(join(built, "orchestra", "library.json"), "utf8"));
  assert.ok(librarySnapshotSchema.safeParse(published).success);
  assert.equal(published.orchestrations[0].id, "full-team");
  assert.equal(published.orchestrations[0].approval, "always");
  assert.equal(published.orchestrations[0].route.length, 9);
  assert.equal(published.orchestrations[0].agents.length, 9);
  assert.equal(nodeFileIo.exists(join(bare, "orchestra", "library.json")), false);
});

test("US8 check refuses a file over 1 MiB and a path that is not absolute", async () => {
  const base = folder();
  const space = env(base);
  const large = join(base, "large.json");
  writeFileSync(large, " ".repeat(1_048_577));
  const tooLarge = await run(space, "check", large);
  assert.equal(tooLarge.code, 1);
  assert.equal(body(tooLarge).reason, "The file exceeds 1 MiB");
  const relative = await run(space, "check", "document.json");
  assert.equal(relative.code, 1);
  assert.equal(body(relative).reason, "A file path must be absolute");
  const absent = await run(space, "check", join(base, "absent.json"));
  assert.equal(body(absent).reason, "The file does not exist");
});

test("US9 the starter seed is idempotent and still matches the version 1 template", async () => {
  const base = folder();
  const space = env(base);
  const first = await run(space, "seed");
  assert.equal(first.code, 0);
  const second = await run(space, "seed");
  assert.equal(second.code, 0);
  const shown = await run(space, "show", "full-team");
  assert.equal(body(shown).revision, 1);
  const document = body(shown).document as ReturnType<typeof starter>;
  assert.deepEqual(document.modelSlots.reasoning, {
    instanceId: "claudeAgent",
    model: "claude-opus-5-5",
  });
  assert.ok(Object.values(document.modelSlots).every((binding) => binding !== null));
  const compiled = compileWorkflow(document, sha256);
  assert.ok(compiled.ok);
  assert.deepEqual(
    compareWithV1(
      { ...document, modelSlots: starter().modelSlots },
      compiled.graph,
      parseTeam(JSON.parse(readFileSync("templates/full-team.json", "utf8"))),
    ),
    [],
  );
  const listed = await run(space, "list");
  assert.equal((body(listed).orchestrations as unknown[]).length, 1);
});

test("seeding binds an earlier starter that has no models as one new revision", async () => {
  const base = folder();
  const space = env(base);
  await installStarter(deps(space), context, "Full Team", starter());
  const seeded = await run(space, "seed");
  assert.equal(seeded.code, 0, JSON.stringify(body(seeded)));
  assert.equal((await run(space, "seed")).code, 0);
  const shown = body(await run(space, "show", "full-team"));
  assert.equal(shown.revision, 2);
  const document = shown.document as ReturnType<typeof starter>;
  assert.deepEqual(document.modelSlots.coding, { instanceId: "codex", model: "gpt-6.3-astra" });
});

test("the starter is protected and a lifecycle change republishes the snapshot", async () => {
  const base = folder();
  const built = join(base, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, "orchestra-interface.json"), "{}");
  const space = env(base, { interfaceFolders: [built] });
  assert.equal((await run(space, "seed")).code, 0);
  const refused = await run(space, "archive", "full-team");
  assert.equal(refused.code, 1);
  assert.equal(body(refused).reason, "starter-protected");
  const created = await createWorkflow(deps(space), context, "Mine", starter());
  assert.ok(created.ok);
  const renamed = await run(space, "rename", "orch-proposed", "--name", "My orchestration");
  assert.equal(renamed.code, 0);
  const published = JSON.parse(readFileSync(join(built, "orchestra", "library.json"), "utf8"));
  assert.deepEqual(
    published.orchestrations.map((entry: { name: string }) => entry.name),
    ["Full Team", "My orchestration"],
  );
  const archived = await run(space, "archive", "orch-proposed");
  assert.equal(archived.code, 0);
  const shown = await run(space, "show", "orch-proposed");
  assert.equal(body(shown).archived, true);
});

test("a proposal writes a document and never touches the library", async () => {
  const base = folder();
  const started: string[] = [];
  const space = env(base, {
    startSave: async (proposal) => void started.push(proposal.attempt),
  });
  const path = documentFile(
    base,
    edit(starter(), (d) => (d.policy = { approval: "follow-thread" })),
  );
  const proposed = await run(
    space,
    "propose",
    path,
    "--id",
    "mine",
    "--name",
    "Mine",
    "--thread",
    "thread-1",
  );
  assert.equal(proposed.code, 0);
  assert.equal(body(proposed).started, true);
  assert.equal(started.length, 1);
  const file = body(proposed).proposal as string;
  const saved = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(saved.thread, "thread-1");
  assert.deepEqual(saved.document.policy, { approval: "follow-thread" });
  assert.deepEqual(body(await run(space, "list")).orchestrations, []);
});

test("a bad invocation is a usage error and a refused check names every diagnostic path", async () => {
  const base = folder();
  const space = env(base);
  assert.equal((await run(space, "invent")).code, 2);
  assert.equal((await run(space, "show")).code, 2);
  assert.equal((await run(space, "rename", "x", "--name", "")).code, 2);
  const broken = documentFile(base, { schemaVersion: 2, entry: "a" });
  const refused = await run(space, "check", broken);
  assert.equal(refused.code, 1);
  assert.equal(body(refused).reason, "invalid");
  assert.ok((body(refused).diagnostics as unknown[]).length > 0);
});

test("a write never deletes a revision it could not load, and an older break does not disable it", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Full Team copy", starter())).ok);
  assert.ok(
    (
      await createWorkflow(
        { ...library, newWorkflowId: () => "other" },
        context,
        "Other",
        starter(),
      )
    ).ok,
  );
  const file = join(space.root, "library.json");
  const rows = JSON.parse(readFileSync(file, "utf8"));
  rows.revisions[0].document.schemaVersion = 3;
  writeFileSync(file, JSON.stringify(rows));

  const listed = await run(space, "list");
  assert.deepEqual(
    (body(listed).orchestrations as { id: string; damaged: boolean }[]).map((e) => [
      e.id,
      e.damaged,
    ]),
    [
      ["orch-proposed", true],
      ["other", false],
    ],
  );
  const quarantined = await run(space, "show", "orch-proposed");
  assert.equal(quarantined.code, 0);
  assert.equal(body(quarantined).damaged, true);
  assert.equal((body(quarantined).document as { schemaVersion: number }).schemaVersion, 3);
  assert.equal((await run(space, "show", "orch-proposed", "--runnable", "true")).code, 1);

  const archived = await run(space, "archive", "other");
  assert.equal(archived.code, 0);
  const after = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(after.revisions.length, 2);
  assert.deepEqual(
    after.revisions.map((r: { document: { schemaVersion: number } }) => r.document.schemaVersion),
    [2, 3],
  );
});

test("an older broken revision is not the current one, so the workflow still runs", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Mine", starter())).ok);
  assert.ok(
    (
      await publishRevision(library, context, {
        workflowId: "orch-proposed",
        expectedParent: 1,
        document: edit(starter(), (d) => (node(d, "report").label = "Final report")),
      })
    ).ok,
  );
  const file = join(space.root, "library.json");
  const rows = JSON.parse(readFileSync(file, "utf8"));
  rows.revisions[0].executionDigest = "sha256:" + "0".repeat(64);
  writeFileSync(file, JSON.stringify(rows));

  const listed = await run(space, "list");
  assert.equal((body(listed).orchestrations as { damaged: boolean }[])[0].damaged, false);
  assert.equal((await run(space, "show", "orch-proposed", "--runnable", "true")).code, 0);
  assert.equal(
    (await run(space, "show", "orch-proposed", "--revision", "1", "--runnable", "true")).code,
    1,
  );
});

test("the store refuses a write from a stale read and a document over 1 MiB", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Mine", starter())).ok);
  const stale = await library.store.read("local");
  assert.ok(
    (
      await publishRevision(library, context, {
        workflowId: "orch-proposed",
        expectedParent: 1,
        document: edit(starter(), (d) => (node(d, "plan").label = "Work plan")),
      })
    ).ok,
  );
  const written = await library.store.replace("local", stale.version, {
    ...stale,
    version: stale.version + 1,
  });
  assert.equal(written, false);
  const before = readFileSync(join(space.root, "library.json"), "utf8");
  const large = edit(starter(), (d) => (d.assets[0].text = "a".repeat(1_048_577)));
  await assert.rejects(
    library.store.replace("local", JSON.parse(before).version, {
      ...stale,
      version: JSON.parse(before).version + 1,
      entries: [],
      revisions: [{ ...stale.revisions[0], document: large }],
    }),
    /exceeds 1 MiB/,
  );
  assert.equal(readFileSync(join(space.root, "library.json"), "utf8"), before);
});

test("the lease admits one writer, is released, and a corrupt index falls back to its backup", async () => {
  const base = folder();
  const space = env(base);
  const first = await libraryLock(space.root);
  assert.ok(first);
  assert.equal(await libraryLock(space.root), undefined);
  await first.release();
  const second = await libraryLock(space.root);
  assert.ok(second);
  await second.release();

  assert.equal((await run(space, "seed")).code, 0);
  assert.ok(
    (
      await createWorkflow(
        deps(space, () => "second"),
        context,
        "Second",
        starter(),
      )
    ).ok,
  );
  const file = join(space.root, "library.json");
  const good = readFileSync(file, "utf8");
  writeFileSync(file, "{ not json");
  const recovered = await run(space, "list");
  assert.equal(recovered.code, 0);
  assert.deepEqual(
    (body(recovered).orchestrations as { id: string }[]).map((entry) => entry.id),
    ["full-team"],
  );
  writeFileSync(file, good);
});

test("models, publish, restore and a repeated proposal answer from the library", async () => {
  const base = folder();
  const built = join(base, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, "orchestra-interface.json"), "{}");
  const space = env(base, { interfaceFolders: [built] });
  assert.equal((await run(space, "seed")).code, 0);
  const models = await run(space, "models");
  assert.equal(models.code, 0);
  assert.deepEqual(
    (body(models).slots as { slot: string; binding: unknown }[]).map((s) => [s.slot, s.binding]),
    [
      ["reasoning", { instanceId: "claudeAgent", model: "claude-opus-5-5" }],
      ["coding", { instanceId: "codex", model: "gpt-6.3-astra" }],
      ["testing", { instanceId: "claudeAgent", model: "claude-sonnet-5-5" }],
      ["alternate", { instanceId: "codex", model: "gpt-6-astra" }],
    ],
  );
  assert.equal((body(models).agents as unknown[]).length, 9);
  assert.equal((await run(space, "publish")).code, 0);
  assert.ok(nodeFileIo.exists(join(built, "orchestra", "library.json")));

  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Mine", starter())).ok);
  assert.equal((await run(space, "archive", "orch-proposed")).code, 0);
  assert.equal((await run(space, "restore", "orch-proposed")).code, 0);
  assert.equal(body(await run(space, "show", "orch-proposed")).archived, false);

  const path = documentFile(base, starter());
  const once = await run(
    space,
    "propose",
    path,
    "--id",
    "mine",
    "--name",
    "Mine",
    "--thread",
    "t1",
  );
  const twice = await run(
    space,
    "propose",
    path,
    "--id",
    "mine",
    "--name",
    "Mine",
    "--thread",
    "t1",
  );
  assert.equal(once.code, 0);
  assert.equal(body(once).proposal, body(twice).proposal);
  assert.notEqual(body(once).attempt, body(twice).attempt);
});

test("a credential in a role name or a step label is refused too", async () => {
  const base = folder();
  const space = env(base);
  const secret = "ghp_" + "b".repeat(36);
  const named = documentFile(
    base,
    edit(starter(), (d) => (d.roles[0].name = "Analyst " + secret)),
  );
  const refusedName = await run(space, "check", named);
  assert.equal(refusedName.code, 1);
  assert.deepEqual(
    (body(refusedName).diagnostics as { path: string }[]).map((d) => d.path),
    ["/roles/0/name"],
  );
  const labelled = documentFile(
    base,
    edit(starter(), (d) => (d.nodes[0].label = "Step " + secret)),
  );
  const refusedLabel = await run(space, "check", labelled);
  assert.deepEqual(
    (body(refusedLabel).diagnostics as { path: string }[]).map((d) => d.path),
    ["/nodes/0/label"],
  );
});

test("a failed publish does not turn a completed write into a failure", async () => {
  const base = folder();
  const built = join(base, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, "orchestra-interface.json"), "{}");
  const elsewhere = join(base, "elsewhere");
  mkdirSync(elsewhere);
  link(elsewhere, join(built, "orchestra"));
  const space = env(base, { interfaceFolders: [built] });
  const seeded = await run(space, "seed");
  assert.equal(seeded.code, 0, JSON.stringify(body(seeded)));
  assert.deepEqual(body(seeded).published, []);
  assert.match(String(body(seeded).publishError), /redirected location/);
  const listed = await run(space, "list");
  assert.equal((body(listed).orchestrations as unknown[]).length, 1);
});

test("the lease admits one writer and is released", async () => {
  const base = folder();
  const space = env(base);
  const first = await libraryLock(space.root);
  assert.ok(first);
  assert.equal(await libraryLock(space.root), undefined, "a second writer is refused");
  await first.release();
  const second = await libraryLock(space.root);
  assert.ok(second, "the lease is free after release");
  await second.release();
});

test(
  "a stale lock file is cleared and an unreadable one refuses",
  { skip: process.platform === "win32" },
  async () => {
    const base = folder();
    const space = env(base);
    mkdirSync(space.root, { recursive: true });
    const lock = lockAddress(space.root);
    const held = (pid: number) => JSON.stringify({ pid, startedAt: "2026-12-15T00:00:00.000Z" });
    writeFileSync(lock, held(process.pid));
    assert.equal(await libraryLock(space.root), undefined, "a live owner refuses the lease");
    writeFileSync(lock, held(2 ** 22 + 7));
    const cleared = await libraryLock(space.root);
    assert.ok(cleared, "an owner that is gone is cleared");
    await cleared.release();
    writeFileSync(lock, "");
    assert.equal(
      await libraryLock(space.root),
      undefined,
      "a lock with no owner on disk is refused, never taken from under a writer",
    );
    const blocked = await run(space, "list");
    assert.equal(blocked.code, 1);
    assert.equal(body(blocked).reason, "contended");
    assert.equal(body(blocked).lock, lock);
    unlinkSync(lock);
  },
);

test("an entry whose current revision has no row at all is damaged", async () => {
  const base = folder();
  const space = env(base);
  assert.equal((await run(space, "seed")).code, 0);
  const file = join(space.root, "library.json");
  const rows = JSON.parse(readFileSync(file, "utf8"));
  rows.entries[0].currentRevision = 99;
  writeFileSync(file, JSON.stringify(rows));
  const listed = await run(space, "list");
  assert.deepEqual(
    (body(listed).orchestrations as { damaged: boolean; revision: number }[]).map((entry) => [
      entry.damaged,
      entry.revision,
    ]),
    [[true, 99]],
  );
  const shown = await run(space, "show", "full-team");
  assert.equal(shown.code, 1);
  assert.equal(body(shown).reason, "not-found");
});

test("a quarantined row over the limit does not block a later write, and show keeps its shape", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Mine", starter())).ok);
  assert.ok(
    (
      await createWorkflow(
        deps(space, () => "other"),
        context,
        "Other",
        starter(),
      )
    ).ok,
  );
  const file = join(space.root, "library.json");
  const rows = JSON.parse(readFileSync(file, "utf8"));
  rows.revisions[0].document = { schemaVersion: 2, blob: "a".repeat(1_100_000) };
  writeFileSync(file, JSON.stringify(rows));

  const archived = await run(space, "archive", "other");
  assert.equal(archived.code, 0, JSON.stringify(body(archived)));
  const shown = await run(space, "show", "orch-proposed");
  assert.equal(shown.code, 0);
  assert.deepEqual(Object.keys(body(shown)).sort(), [
    "archived",
    "current",
    "damaged",
    "digest",
    "document",
    "id",
    "name",
    "ok",
    "recovered",
    "revision",
    "starter",
    "summary",
  ]);
  assert.equal(body(shown).archived, false);
  assert.equal(body(shown).summary, null);
  assert.equal(body(shown).damaged, true);
});

test("a recovered index does not overwrite its own backup", async () => {
  const base = folder();
  const space = env(base);
  const library = deps(space);
  assert.ok((await createWorkflow(library, context, "Mine", starter())).ok);
  assert.ok(
    (
      await createWorkflow(
        deps(space, () => "other"),
        context,
        "Other",
        starter(),
      )
    ).ok,
  );
  const file = join(space.root, "library.json");
  writeFileSync(file, "{ not json");
  const recovered = await run(space, "list");
  assert.equal(recovered.code, 0);
  assert.equal(body(recovered).recovered, true);
  assert.equal((body(recovered).orchestrations as unknown[]).length, 1);
  const archived = await run(space, "archive", "orch-proposed");
  assert.equal(archived.code, 0);
  const kept = readFileSync(file + ".bak", "utf8");
  assert.equal(JSON.parse(kept).entries.length, 1);
  writeFileSync(file, "{ not json again");
  assert.equal((await run(space, "list")).code, 0);
});

test("US9 the id the CLI really generates survives a duplicate and a list", async () => {
  const base = folder();
  const space = env(base);
  const made = await createWorkflow(deps(space), context, "Mine", starter());
  assert.ok(made.ok);
  for (let index = 0; index < 50; index++) {
    const copy = await duplicateWorkflow(
      deps(space, newWorkflowId),
      context,
      made.entry.workflowId,
      "Copy " + index,
    );
    assert.ok(copy.ok, JSON.stringify(copy));
  }
  const listed = await run(space, "list");
  assert.equal(listed.code, 0);
  const entries = body(listed).orchestrations as { id: string; damaged: boolean }[];
  assert.equal(entries.length, 51);
  assert.deepEqual(
    entries.filter((entry) => entry.damaged),
    [],
  );
  for (const entry of entries) assert.match(entry.id, /^[a-z][a-z0-9-]{0,63}$/);
});
