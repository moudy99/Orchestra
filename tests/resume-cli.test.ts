import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import type { Reply } from "../src/adapters/conductor/conduct.ts";
import { payload, stored } from "./support/orchestra.ts";
import { stale } from "../extension/bin/lock.ts";

function disposableHome(root: string) {
  if (process.platform === "win32") return join(root, "Orchestra");
  if (process.platform === "darwin")
    return join(root, "Library", "Application Support", "Orchestra");
  return join(root, ".orchestra");
}

test("a long recovery keeps its lock while its process is alive", (t) => {
  const root = mkdtempSync(join(tmpdir(), "orchestra-lock-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const lock = join(root, "trial.lock");
  writeFileSync(lock, String(process.pid));
  utimesSync(lock, 1, 1);
  assert.equal(stale(lock), false);
  writeFileSync(lock, "");
  assert.equal(stale(lock), false);
  utimesSync(lock, 1, 1);
  assert.equal(stale(lock), true);
});

test("separate CLI processes recover one ticket, child and latest turn in a disposable profile", (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "orchestra-resume-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const data = join(disposableHome(root), "data");
  const project = join(root, "plain folder");
  const ticket = "orchestra-20261219-1345-aabb";
  for (const folder of [project, join(data, "requests"), join(data, "orchestrations")])
    mkdirSync(folder, { recursive: true });
  const request = join(data, "requests", ticket + ".json");
  writeFileSync(
    request,
    JSON.stringify(payload({ project, threadId: "main", runtimeMode: "auto" })),
  );
  writeFileSync(
    join(data, "orchestrations", "library.json"),
    JSON.stringify({ revisions: [stored()] }),
  );
  const windows = process.platform === "win32";
  const fake = join(root, windows ? "host.cmd" : "host");
  if (windows) writeFileSync(fake, '@type "%~dp0child.json"\r\n');
  else writeFileSync(fake, '#!/bin/sh\ncat "$(dirname "$0")/child.json"\n', { mode: 0o755 });
  const cli = (...args: string[]) => {
    const result = spawnSync(
      process.execPath,
      [resolve("dist/bin/orchestra-run.cjs"), args[0], ticket, ...args.slice(1)],
      {
        cwd: project,
        encoding: "utf8",
        env: { ...process.env, LOCALAPPDATA: root, HOME: root, T3CODE_CLI_PATH: fake },
        windowsHide: true,
      },
    );
    assert.ok(result.stdout, result.stderr);
    return JSON.parse(result.stdout) as Reply;
  };
  const start = cli("start");
  assert.ok(start.ok && start.state === "waiting");
  const [agent] = start.next;
  assert.ok(agent.do === "delegate");
  assert.ok(cli("bind", agent.step, "child").ok);
  assert.ok(cli("stop", "--thread-idle", "--checkpoint", "1").ok);
  rmSync(request);
  const resume = () => cli("resume", "--thread", "main", "--mode", "auto");
  assert.equal(cli("resume", "--thread", "main", "--mode", "full-access").ok, false);
  assert.equal(cli("resume", "--thread", "other", "--mode", "auto").ok, false);
  const child = (status: string, latestRunId: string) =>
    writeFileSync(
      join(root, "child.json"),
      JSON.stringify({
        thread: {
          status,
          latestRunId,
          runtimeMode: "auto",
          relationshipToParent: "subagent",
          parentThreadId: "main",
          providerInstanceId: agent.target?.providerInstanceId,
          model: agent.target?.model,
        },
        messages: [
          { role: "user", text: agent.task, runId: "initial" },
          {
            role: "assistant",
            text: JSON.stringify({ requirements: "Old partial", openQuestions: [] }),
            runId: "initial",
          },
          {
            role: "assistant",
            text: JSON.stringify({
              requirements: "Deliver greeting",
              openQuestions: [],
              discovery: "src/greet.ts",
            }),
            runId: "resumed",
          },
        ],
      }),
    );
  child("interrupted", "initial");
  const paused = resume();
  assert.ok(paused.ok && paused.state === "waiting");
  assert.equal(paused.running[0].interrupted, true);
  assert.equal(paused.running[0].thread, "child");
  assert.notEqual(paused.running[0].clientRequestId, agent.clientRequestId);
  const again = resume();
  assert.deepEqual(again, paused);
  child("completed", "resumed");
  const next = resume();
  assert.ok(next.ok && next.state === "waiting");
  assert.deepEqual(
    next.next.map((item) => item.step),
    ["n-plan-1"],
  );
  const plan = readFileSync(join(data, "runs", ticket, "n-plan-1.md"), "utf8");
  assert.match(plan, /Deliver greeting/);
  assert.match(plan, /src\/greet.ts/);
  assert.doesNotMatch(plan, /Old partial/);
});
