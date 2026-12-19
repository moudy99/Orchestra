import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { publishRuns, readJson } from "../src/adapters/conductor/publish.ts";
import type { RunIndex, RunView } from "../src/adapters/conductor/view.ts";
import { RefusedPath, unlinkedPath } from "../src/adapters/library/io.ts";
import { nodeFileIo } from "../src/adapters/library/node-io.ts";
import { interfaceMarker } from "../src/adapters/library/publish.ts";

function view(ticket: string, startedAt: number): RunView {
  return {
    schema: 1,
    ticket,
    title: ticket,
    state: "completed",
    startedAt,
    updatedAt: 9,
    steps: [],
  };
}

function home() {
  const root = mkdtempSync(join(tmpdir(), "orchestra-publish-"));
  const built = join(root, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, interfaceMarker), "{}");
  mkdirSync(join(root, "interface", "unbuilt"), { recursive: true });
  mkdirSync(join(root, "data", "runs"), { recursive: true });
  return { root, built, runs: join(root, "data", "runs") };
}

function listed(built: string) {
  const index = readJson(join(built, "orchestra", "runs.json")) as RunIndex;
  return index.runs.map((run) => run.ticket);
}

test("a command publishes its run and the list to built interfaces only", () => {
  const made = home();
  publishRuns(made.root, view("t1", 1));
  publishRuns(made.root, view("t2", 2));
  assert.deepEqual(listed(made.built), ["t2", "t1"]);
  assert.deepEqual(readdirSync(join(made.built, "orchestra", "runs")).sort(), [
    "t1.json",
    "t2.json",
  ]);
  assert.equal(existsSync(join(made.root, "interface", "unbuilt", "orchestra")), false);
});

test("a damaged or misnamed stored view is left out and the others are still published", () => {
  const made = home();
  writeFileSync(join(made.runs, "broken.view.json"), '{"schema":1,"tick');
  writeFileSync(join(made.runs, "evil.view.json"), JSON.stringify(view("..\\..\\escaped", 5)));
  writeFileSync(
    join(made.runs, "holes.view.json"),
    JSON.stringify({ ...view("holes", 6), steps: [null] }),
  );
  publishRuns(made.root, view("t1", 1));
  assert.deepEqual(listed(made.built), ["t1"]);
  assert.deepEqual(readdirSync(join(made.built, "orchestra", "runs")), ["t1.json"]);
  assert.equal(existsSync(join(made.root, "interface", "escaped.json")), false);
});

test("publishing again restores missing run files and removes the ones no longer listed", () => {
  const made = home();
  publishRuns(made.root, view("t1", 1));
  const folder = join(made.built, "orchestra", "runs");
  writeFileSync(join(folder, "gone.json"), "{}");
  writeFileSync(join(folder, "t9.json.tmp-1"), "{}");
  writeFileSync(join(made.runs, "t2.view.json"), JSON.stringify(view("t2", 2)));
  publishRuns(made.root);
  assert.deepEqual(readdirSync(folder).sort(), ["t1.json", "t2.json", "t9.json.tmp-1"]);
  assert.deepEqual(listed(made.built), ["t2", "t1"]);
});

test("publishing with no run yet writes an empty list", () => {
  const made = home();
  publishRuns(made.root);
  assert.deepEqual(listed(made.built), []);
  assert.deepEqual(readdirSync(join(made.built, "orchestra", "runs")), []);
});

test("republishing migrates an old idle stop, keeps explicit stops final and preserves older unfinished tickets", () => {
  const made = home();
  const legacy = {
    ...view("idle", 1),
    state: "stopped",
    reason: "Stopped after its thread stopped",
    steps: [{ step: "n-plan-1", state: "stopped" }],
  };
  writeFileSync(join(made.runs, "idle.view.json"), JSON.stringify(legacy));
  for (let n = 2; n <= 52; n++) {
    const ticket = "finished-" + n;
    writeFileSync(join(made.runs, ticket + ".view.json"), JSON.stringify(view(ticket, n)));
  }
  publishRuns(made.root, {
    ...view("manual", 53),
    state: "stopped",
    reason: "Stopped by the user",
  });
  const index = readJson(join(made.built, "orchestra", "runs.json")) as RunIndex;
  assert.equal(index.runs[0].state, "stopped");
  assert.equal(index.runs.at(-1)?.state, "paused");
  assert.deepEqual(index.retired, ["finished-3", "finished-2"]);
  const migrated = readJson(join(made.built, "orchestra", "runs", "idle.json")) as RunView;
  assert.equal(migrated.steps[0].state, "paused");
});

test("a redirected runs folder inside the interface is refused", () => {
  const made = home();
  const elsewhere = mkdtempSync(join(tmpdir(), "orchestra-elsewhere-"));
  mkdirSync(join(made.built, "orchestra"));
  symlinkSync(elsewhere, join(made.built, "orchestra", "runs"), "junction");
  const target = join(made.built, "orchestra", "runs");
  assert.throws(() => unlinkedPath(made.built, target, nodeFileIo), RefusedPath);
  assert.throws(() => publishRuns(made.root, view("t1", 1)), RefusedPath);
  assert.deepEqual(readdirSync(elsewhere), []);
});
