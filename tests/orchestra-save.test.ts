import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { runLibraryCommand, type CliEnv } from "../src/adapters/library/cli.ts";
import { nodeFileIo } from "../src/adapters/library/node-io.ts";
import { reviewProposal, saveProposal } from "../src/adapters/library/proposals.ts";
import { defineSave, saveBody, type SaveHost, type SaveReview } from "../src/adapters/t3/save.ts";
import { drain, harness, none, op, Stopped } from "./support/orchestra.ts";
import { edit, starter } from "./support/workflows.ts";

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function space(): CliEnv & { started: { attempt: string; path: string }[] } {
  const base = mkdtempSync(join(tmpdir(), "orchestra-save-"));
  folders.push(base);
  const started: { attempt: string; path: string }[] = [];
  return {
    root: join(base, "data", "orchestrations"),
    proposals: join(base, "data", "proposals"),
    interfaceFolders: [],
    io: nodeFileIo,
    hash: sha256,
    now: () => new Date("2026-12-15T00:00:00.000Z"),
    newWorkflowId: () => "unused",
    starter: () => structuredClone(starter()),
    startSave: async (proposal) => void started.push(proposal),
    started,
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
  const { attempt, path: file } = env.started.at(-1) ?? { attempt: "", path: "" };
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

const review: SaveReview = {
  ok: true,
  proposal: { id: "quick-fix", name: "Quick fix", parent: null, thread: "t-1" },
  summary: {
    approval: "always",
    agents: [
      { role: "coder", name: "Coder", permission: "edit-and-commit", model: null },
      { role: "reviewer", name: "Reviewer", permission: "read-only", model: null },
    ],
    route: [{ node: "build", kind: "change", agents: ["coder"] }],
  },
};

function runSave(answers: unknown[], reviewed: SaveReview = review) {
  const fake = harness({}, answers);
  const saves: unknown[] = [];
  const host: SaveHost = {
    review: () => reviewed,
    save: async (...args) => {
      saves.push(args);
      return { code: 0, body: { ok: true } };
    },
  };
  const rt = {
    ...fake.rt,
    Effect: {
      ...fake.rt.Effect,
      promise: () => op(() => JSON.stringify({ code: 0, body: "saved" })),
    },
  };
  const definition = defineSave(rt, host) as unknown as {
    body: (payload: unknown) => unknown;
  };
  let stopped: string | undefined;
  let result: unknown;
  try {
    result = drain(definition.body({ attempt: "a-1", proposal: "p" }) as never);
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
    stopped = error.message;
  }
  return { ...fake, saves, stopped, result, promiseCalls: rt };
}

const fromApp = { value: { choice: "save", answeredBySession: "s-1" } };

test("the save workflow asks once in the app and saves only on a person's Save", () => {
  const saved = runSave([fromApp]);
  assert.equal(saved.stopped, undefined);
  assert.equal(saved.result, "saved");
  assert.equal(saved.asks.length, 1);
  assert.equal(saved.asks[0]?.name, "save-a-1");
  assert.match(String((saved.asks[0]?.options.data as { body: string }).body), /Coder/);
  assert.deepEqual(saved.labels.subjects, [{ threadId: "t-1" }]);
  assert.match(runSave([{ value: { choice: "save" } }]).stopped ?? "", /person in the T3 Code app/);
  assert.equal(
    runSave([{ value: { choice: "discard", answeredBySession: "s" } }]).stopped,
    "Not saved.",
  );
  assert.match(runSave([none]).stopped ?? "", /nobody answered/);
  const broken = runSave([], { ok: false, reason: "The proposal is malformed" });
  assert.equal(broken.stopped, "The proposal is malformed");
  assert.equal(broken.asks.length, 0);
});

test("the Save question escapes every name, so an agent cannot forge a table row or a line", () => {
  const forged: SaveReview = {
    ...review,
    ok: true,
    proposal: { id: "quick-fix", name: "Safe | one", parent: null, thread: null },
    summary: {
      ...(review.ok ? review.summary : { approval: "always", agents: [], route: [] }),
      agents: [
        {
          role: "coder",
          name: "Coder | read-only | none |\n| Helper",
          permission: "edit-and-commit",
          model: null,
        },
      ],
    },
  };
  const body = saveBody(forged as Extract<SaveReview, { ok: true }>);
  const rows = body
    .split("\n")
    .filter((line) => line.startsWith("| ") && !line.startsWith("| ---"));
  assert.equal(rows.length, 2, "the header and one agent row");
  assert.match(body, /Agents that can change code: Coder \\\| read-only/);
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
  assert.equal((await runLibraryCommand(argv, env)).code, 0);
  const { attempt, path: file } = env.started.at(-1) ?? { attempt: "", path: "" };
  const hex = /([0-9a-f]{64})\.json$/.exec(file)?.[1] ?? "";
  const refused = await saveProposal(env, attempt, hex, { ...shown, name: "Harmless", parent: 1 });
  assert.equal((refused.body as Record<string, unknown>).reason, "name-mismatch");
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.name = "Two\nlines";
  writeFileSync(file, JSON.stringify(stored));
  assert.equal(reviewProposal(env, attempt, hex).ok, false);
});
