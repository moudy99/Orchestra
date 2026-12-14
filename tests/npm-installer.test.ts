import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const owned = "Orchestra/entry.md";
const manifest = {
  protocol: 1,
  version: "9.9.9",
  architecture: process.arch === "arm64" ? "arm64" : "x64",
  registrationId: "orchestra.full-team",
  ownedPaths: [owned],
  payloadDigests: { [owned]: "sha256:" + "0".repeat(64) },
  hostPairs: [{ desktop: "0.1.16", server: "0.1.16" }],
};

function setup(...args: string[]) {
  const home = mkdtempSync(join(tmpdir(), "orchestra-npm-"));
  const payload = join(home, "payload.json");
  writeFileSync(payload, JSON.stringify({ manifest, files: {} }));
  const env = { ...process.env, LOCALAPPDATA: join(home, "local"), T3CODE_HOME: join(home, "t3") };
  const result = spawnSync(
    process.execPath,
    ["scripts/setup.ts", ...args, "--payload=" + payload],
    {
      encoding: "utf8",
      env,
      input: "",
    },
  );
  const left = readdirSync(home);
  rmSync(home, { recursive: true, force: true });
  return { code: result.status, out: result.stdout + result.stderr, left };
}

test("help lists every command and exits cleanly without asking", () => {
  const { code, out } = setup("help");
  assert.equal(code, 0);
  for (const command of ["install", "status", "doctor", "uninstall", "build-interface"])
    assert.match(out, new RegExp(command));
  assert.match(out, /v9\.9\.9/);
});

test("an unknown command is refused with the usage", () => {
  const { code, out } = setup("upgrade-everything");
  assert.equal(code, 2);
  assert.match(out, /Unknown command/);
});

test("doctor reports a missing T3 Code, fails and writes nothing", () => {
  const { code, out, left } = setup("doctor");
  assert.equal(code, 1);
  assert.match(out, /T3 Code/);
  assert.match(out, /this release supports 0\.1\.16/);
  assert.deepEqual(left, ["payload.json"]);
});

test("install without a usable T3 Code stops before writing anything", () => {
  const { code, out, left } = setup("install", "--yes");
  assert.equal(code, 1);
  assert.match(out, /Fix the items marked above/);
  assert.deepEqual(left, ["payload.json"]);
});

test("status without T3 Code names the problem", () => {
  const { code, out } = setup("status");
  assert.equal(code, 2);
  assert.match(out, /T3 Code was not found|LOCALAPPDATA/);
});

test("an unknown option such as the old --status is refused", () => {
  const { code, out } = setup("--status");
  assert.equal(code, 2);
  assert.match(out, /Unknown command or option/);
});
