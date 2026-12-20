import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { decodeWorkflow } from "../src/adapters/contracts/workflow.ts";
import { runLibraryCommand, type CliEnv } from "../src/adapters/library/cli.ts";
import { nodeFileIo } from "../src/adapters/library/node-io.ts";
import { compileWorkflow } from "../src/application/compile-workflow.ts";
import type { WorkflowDocument } from "../src/domain/revision.ts";
import { start, stored } from "./support/orchestra.ts";
import { edit, node, nodeIndex, starter } from "./support/workflows.ts";

const head = "c".repeat(40);
const fixed = "d".repeat(40);
const plan = { requirements: "Goal: greet. AC1 says hello. C1 adds greet().", openQuestions: [] };
const approve = { value: { choice: "approve", answeredBySession: "s-1" } };
const clean = { head, outcome: "done", summary: "Matches the plan", findings: [] };
const broken = { head, outcome: "fix", summary: "AC1 fails", findings: ["F1 greet() is unused"] };

function squad(): WorkflowDocument {
  const decoded = decodeWorkflow(JSON.parse(readFileSync("templates/dev-squad.v2.json", "utf8")));
  assert.ok(decoded.ok, JSON.stringify(!decoded.ok && decoded.diagnostics));
  return decoded.document;
}

function run(script: Record<string, unknown>, answers: unknown[]) {
  return start(script, answers, {
    library: stored(squad()),
    extras: { tip: (value: string) => value || head },
  });
}

const base = {
  "n-plan-1": plan,
  "n-implement-1": { head, branch: "orchestra/run-1", summary: "C1 done" },
};

test("Dev Squad compiles with three named agents and only the implementer writes", () => {
  const document = squad();
  assert.ok(compileWorkflow(document, sha256).ok);
  assert.deepEqual(
    document.roles.map((role) => [role.name, role.permission]),
    [
      ["Walter White (Planner)", "read-only"],
      ["Jesse Pinkman (Implementer)", "edit-and-commit"],
      ["Gus Fring (Code Reviewer)", "read-only"],
    ],
  );
  const repeats = document.nodes.flatMap((n) => n.edges.filter((e) => e.repeat));
  assert.deepEqual(repeats, [{ outcome: "revise", to: "plan", repeat: "approval" }]);
});

test("the plan is always shown for approval, and a clean review goes straight to the report", () => {
  const squadRun = run({ ...base, "n-review-1": clean, "n-report-1": { head, report: "Done." } }, [
    approve,
  ]);
  assert.equal(squadRun.stopped, undefined, squadRun.stopped);
  assert.equal((squadRun.result as { status: string }).status, "completed");
  assert.equal((squadRun.result as { fixes: number }).fixes, 0);
  const [ask] = squadRun.asks;
  const choices = (ask.options.choices as { value: string }[]).map((choice) => choice.value);
  assert.deepEqual(choices, ["approve", "revise", "stop"]);
  assert.equal((ask.options.data as { body: string }).body, plan.requirements);
  assert.deepEqual(
    squadRun.calls.map((call) => call.name),
    ["n-plan-1", "n-implement-1", "n-review-1", "n-report-1"],
  );
});

test("review findings get one fix and one recheck, then the run completes either way", () => {
  const script = {
    ...base,
    "n-review-1": broken,
    "n-fix-1": { head: fixed, branch: "orchestra/run-1", summary: "F1 fixed" },
    "n-recheck-1": { ...broken, head: fixed },
    "n-report-1": { head: fixed, report: "F1 still open." },
  };
  const squadRun = run(script, [approve]);
  assert.equal(squadRun.stopped, undefined, squadRun.stopped);
  assert.equal((squadRun.result as { status: string }).status, "completed");
  assert.deepEqual(
    squadRun.calls.map((call) => call.name),
    ["n-plan-1", "n-implement-1", "n-review-1", "n-fix-1", "n-recheck-1", "n-report-1"],
  );
  const fixBrief = String(squadRun.calls[3].options.brief);
  assert.match(fixBrief, /F1 greet\(\) is unused/);
  assert.match(
    String(squadRun.calls[4].options.brief),
    /Earlier findings to verify[\s\S]*F1 greet/,
  );
  assert.match(String(squadRun.calls[5].options.brief), /"gate":"recheck","outcome":"fix"/);
  assert.match(String(squadRun.calls[5].options.brief), /"fixes":1/);
  assert.equal((squadRun.result as { fixes: number }).fixes, 1);
  assert.match(String(squadRun.calls[2].options.brief), /C1 adds greet\(\)/);
});

test("each agent gets the plan and the findings once, and the re-check looks at the fix commits", () => {
  const map = "src/greet.ts exports nothing yet";
  const script = {
    ...base,
    "n-plan-1": { ...plan, discovery: map },
    "n-review-1": broken,
    "n-fix-1": { head: fixed, branch: "orchestra/run-1", summary: "F1 fixed" },
    "n-recheck-1": { ...clean, head: fixed },
    "n-report-1": { head: fixed, report: "Done." },
  };
  const briefs = run(script, [approve]).calls.map((call) => String(call.options.brief));
  const count = (text: string, part: string) => text.split(part).length - 1;
  const [, implement, review, fix, recheck, report] = briefs;
  for (const brief of [implement, review, fix, recheck, report])
    assert.equal(count(brief, plan.requirements), 1);
  assert.equal(count(implement, map), 1);
  assert.equal(count(review, map) + count(report, map), 0);
  assert.equal(count(fix, "F1 greet() is unused"), 1);
  assert.match(recheck, /Commits since the earlier findings\n\nc{40}\.\.d{40}/);
  assert.match(recheck, /resolve each one and break nothing else/);
  assert.doesNotMatch(review, /Commits since|resolve each one/);
});

test("a fix round in a folder outside Git also counts as one correction", () => {
  const changed = { head: "none", branch: "none", summary: "Edited greet.js" };
  const script = {
    "n-plan-1": plan,
    "n-implement-1": changed,
    "n-review-1": { ...broken, head: "none" },
    "n-fix-1": changed,
    "n-recheck-1": { ...clean, head: "none" },
    "n-report-1": { head: "none", report: "Done." },
  };
  const squadRun = start(script, [approve], {
    library: stored(squad()),
    extras: { base: "", repository: false },
  });
  assert.equal(squadRun.stopped, undefined, squadRun.stopped);
  assert.equal((squadRun.result as { fixes: number }).fixes, 1);
  assert.match(String(squadRun.calls[5].options.brief), /"fixes":1/);
});

test("a different agent after the fix reviews the whole change, not just the fix commits", () => {
  const document = edit(squad(), (d) => (node(d, "recheck").assignments[0].role = "planner"));
  const script = {
    ...base,
    "n-review-1": broken,
    "n-fix-1": { head: fixed, branch: "orchestra/run-1", summary: "F1 fixed" },
    "n-recheck-1": { ...clean, head: fixed },
    "n-report-1": { head: fixed, report: "Done." },
  };
  const squadRun = start(script, [approve], {
    library: stored(document),
    extras: { tip: (value: string) => value || head },
  });
  const recheck = String(squadRun.calls[4].options.brief);
  assert.match(recheck, /Earlier findings to verify/);
  assert.doesNotMatch(recheck, /Commits since|resolve each one/);
});

test("an approval that did not come from the T3 Code app never starts the implementer", () => {
  const stop = { value: { choice: "stop", answeredBySession: "s" } };
  const squadRun = run(base, [{ value: { choice: "approve" } }, stop]);
  assert.deepEqual(
    squadRun.calls.map((call) => call.name),
    ["n-plan-1"],
  );
  assert.match(String(squadRun.asks[1].options.title ?? ""), /approval must be given by the user/);
});

test("asking for changes sends the plan back to the same planner before anyone writes", () => {
  const change = { value: { choice: "revise", reason: "Also say bye", answeredBySession: "s" } };
  const script = { "n-plan-1": plan, "n-plan-2": { ...plan, requirements: "Greet and bye" } };
  const stop = { value: { choice: "stop", answeredBySession: "s" } };
  const squadRun = run(script, [change, stop]);
  assert.match(String(squadRun.stopped), /stopped by the user/);
  assert.deepEqual(
    squadRun.calls.map((call) => call.name),
    ["n-plan-1", "n-plan-2"],
  );
  assert.deepEqual(squadRun.calls[1].options.thread, { id: "n-plan-1" });
});

test("confirm belongs only to a human step and fixAbove only to a score review", () => {
  const document = starter();
  const confirmed = edit(document, (d) => (node(d, "confirm").settings = { confirm: true }));
  assert.ok(compileWorkflow(confirmed, sha256).ok);
  const misplaced = edit(document, (d) => (node(d, "score").settings = { confirm: true }));
  const refused = compileWorkflow(misplaced, sha256);
  assert.ok(!refused.ok);
  assert.deepEqual(
    refused.diagnostics.map((d) => [d.code, d.path]),
    [["invalid-setting", "/nodes/" + nodeIndex(document, "score") + "/settings"]],
  );
});

const folders: string[] = [];
after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function library(squadDocument?: () => WorkflowDocument): CliEnv {
  const folder = mkdtempSync(join(tmpdir(), "orchestra-squad-"));
  folders.push(folder);
  mkdirSync(join(folder, "ui"));
  writeFileSync(join(folder, "ui", "orchestra-interface.json"), "{}");
  return {
    root: join(folder, "data", "orchestrations"),
    proposals: join(folder, "data", "proposals"),
    interfaceFolders: [join(folder, "ui")],
    io: nodeFileIo,
    hash: sha256,
    now: () => new Date("2026-12-20T00:00:00.000Z"),
    newWorkflowId: () => "unused",
    starter: () => starter(),
    ...(squadDocument ? { squad: squadDocument } : {}),
  };
}

type Listed = { id: string; name: string; starter: boolean };

async function listed(env: CliEnv) {
  const body = (await runLibraryCommand(["list"], env)).body as { orchestrations: Listed[] };
  return body.orchestrations.map((item) => [item.id, item.name, item.starter]);
}

test("seeding installs Dev Squad beside Full Team as a protected built-in, once", async () => {
  const env = library(squad);
  for (let round = 0; round < 2; round++) {
    const seeded = (await runLibraryCommand(["seed"], env)).body as Record<string, unknown>;
    assert.equal(seeded.ok, true, JSON.stringify(seeded));
    assert.equal(seeded.publishError, undefined, String(seeded.publishError));
    assert.equal((seeded.published as string[]).length, 1);
  }
  assert.deepEqual(await listed(env), [
    ["dev-squad", "Dev Squad", true],
    ["full-team", "Full Team", true],
  ]);
  const archived = await runLibraryCommand(["archive", "dev-squad"], env);
  assert.equal((archived.body as { reason: string }).reason, "starter-protected");
});

test("a library whose Dev Squad document is unreadable still seeds Full Team", async () => {
  const env = library(() => {
    throw Error("The Dev Squad document is missing");
  });
  const seeded = await runLibraryCommand(["seed"], env);
  assert.equal(seeded.code, 0);
  assert.match(String((seeded.body as { squadSkipped: string }).squadSkipped), /missing/);
  assert.deepEqual(await listed(env), [["full-team", "Full Team", true]]);
});
