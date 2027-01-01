import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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
import { install } from "../installer/windows/install.ts";
import { orchestraRoot } from "../installer/windows/manifest.ts";
import { digest, installDeps, type Places } from "../scripts/setup-host.ts";
import { manifestArchitecture, packageJson } from "../scripts/package-extension.ts";
import { sources, version } from "../scripts/payload-sources.ts";
import { librarySnapshotSchema } from "../src/adapters/contracts/library.ts";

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

test("doctor probes an unlisted T3 CLI without opening any thread or changing its selection", (t) => {
  const { places, local, base } = libraryMachine();
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const payload = join(base, "payload.json");
  const portable = { ...manifest, hostPolicy: "thread-reader", hostPairs: [] };
  writeFileSync(payload, JSON.stringify({ manifest: portable, files: {} }));
  const folder = join(places.t3Home, "bin");
  mkdirSync(folder);
  const stub =
    process.platform === "win32"
      ? '@echo off\r\nif "%1"=="--version" (if defined FORCE_COLOR (echo t3 v12.34.56\x1b[39m) else (echo t3 v12.34.56)) else if "%1 %2 %3"=="thread show --help" (echo %OPTIONS%)\r\n'
      : '#!/bin/sh\nif [ "$1" = "--version" ]; then if [ -n "$FORCE_COLOR" ]; then printf "t3 v12.34.56\\033[39m\\n"; else echo "t3 v12.34.56"; fi; elif [ "$*" = "thread show --help" ]; then echo "$OPTIONS"; fi\n';
  writeFileSync(join(folder, process.platform === "win32" ? "t3.cmd" : "t3"), stub, {
    mode: 0o755,
  });
  const probe = (options: string, color = "") =>
    spawnSync(process.execPath, ["scripts/setup.ts", "doctor", "--payload=" + payload], {
      encoding: "utf8",
      env: {
        ...process.env,
        LOCALAPPDATA: local,
        T3CODE_HOME: places.t3Home,
        OPTIONS: options,
        FORCE_COLOR: color || undefined,
      },
    });
  const ready = probe("--messages integer --json");
  assert.match(ready.stdout, /Thread history and JSON output available/);
  if (process.platform === "win32") assert.equal(ready.status, 0, ready.stderr);
  const colored = probe("--messages integer --json", "1");
  assert.match(colored.stdout, /12\.34\.56/);
  assert.doesNotMatch(colored.stdout, /could not be read/);
  const missing = probe("--json");
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /Requires t3 thread show/);
  assert.deepEqual(readdirSync(local), []);
  assert.deepEqual(readdirSync(join(places.t3Home, "userdata")), []);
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

const shipped = [
  "bin/orchestra-lib.cjs",
  "orchestra-lib.cmd",
  "entry.md",
  "start.cmd",
  "lib/full-team.json",
  "lib/full-team.v2.json",
];
const stubbed: Record<string, string> = {
  "lib/adapters/t3/full-team.js": 'export const workflowName = "orchestra-full-team";',
  "lib/adapters/t3/orchestra.js": 'export const workflowName = "orchestra";',
  "lib/adapters/t3/requests.js": "export const requestReader = () => () => ({});",
};

function realPayload() {
  const files: Record<string, string> = {};
  for (const [path, text] of Object.entries(stubbed)) files[orchestraRoot + "/" + path] = text;
  for (const [path, source] of Object.entries(sources)) {
    if (!shipped.includes(path)) continue;
    assert.ok(existsSync(source), path + " is missing at " + source + "; run npm run cli:build");
    files[orchestraRoot + "/" + path] = readFileSync(source, "latin1").replaceAll("\r\n", "\n");
  }
  assert.equal(Object.keys(files).length, shipped.length + Object.keys(stubbed).length);
  return files;
}

function libraryMachine() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-library-install-"));
  const t3Home = join(base, "t3");
  mkdirSync(join(t3Home, "workflows"), { recursive: true });
  mkdirSync(join(t3Home, "userdata"), { recursive: true });
  const local = join(base, "local");
  mkdirSync(local);
  const places: Places = {
    root: join(local, "Orchestra"),
    t3Home,
    hostVersion: "0.1.16",
    serverVersion: "0.1.16",
    architecture: process.arch === "arm64" ? "arm64" : "x64",
    cli: () => "",
    stopRuns: false,
  };
  return { places, local, base };
}

function libraryHome(local: string) {
  if (process.platform === "win32") return join(local, "Orchestra");
  if (process.platform === "darwin")
    return join(local, "Library", "Application Support", "Orchestra");
  return join(local, ".orchestra");
}

function libraryCommand(places: Places, local: string, command: string) {
  const folder = join(places.root, "versions", version);
  return spawnSync(process.execPath, [join(folder, "bin", "orchestra-lib.cjs"), command], {
    encoding: "utf8",
    env: {
      ...process.env,
      LOCALAPPDATA: local,
      HOME: local,
      ORCHESTRA_LIB_STARTER: join(folder, "lib", "full-team.v2.json"),
    },
  });
}

test("a real payload seeds one starter, publishes it, and a second install adds nothing", async () => {
  const files = realPayload();
  const realManifest = {
    protocol: 1,
    version,
    architecture: process.arch === "arm64" ? "arm64" : "x64",
    registrationId: "orchestra.full-team",
    ownedPaths: Object.keys(files),
    payloadDigests: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, digest(text)]),
    ),
    hostPairs: [{ desktop: "0.1.16", server: "0.1.16" }],
  };
  const payload = { signature: "valid", files } as const;
  const { places, local, base } = libraryMachine();
  const home = libraryHome(local);
  const built = join(home, "interface", "0.1.16");
  mkdirSync(built, { recursive: true });
  writeFileSync(join(built, "orchestra-interface.json"), "{}");

  const first = await install(installDeps(places), realManifest, payload);
  assert.equal(first.ok, true);
  assert.ok(existsSync(join(places.root, "versions", version, "bin", "orchestra-lib.cjs")));

  const library = join(home, "data", "orchestrations", "library.json");
  const seeded = libraryCommand(places, local, "seed");
  assert.equal(seeded.status, 0, seeded.stderr);
  const published = libraryCommand(places, local, "publish");
  assert.equal(published.status, 0, published.stderr);

  const before = JSON.parse(readFileSync(library, "utf8")) as {
    entries: readonly { builtIn?: boolean }[];
  };
  assert.equal(before.entries.length, 1);
  assert.equal(before.entries[0]?.builtIn, true);
  const snapshot = JSON.parse(
    readFileSync(join(home, "interface", "0.1.16", "orchestra", "library.json"), "utf8"),
  ) as unknown;
  assert.equal(librarySnapshotSchema.safeParse(snapshot).success, true);

  const again = await install(installDeps(places), realManifest, payload);
  assert.equal(again.ok && again.reused, true);
  assert.equal(libraryCommand(places, local, "seed").status, 0);
  assert.equal(libraryCommand(places, local, "publish").status, 0);
  const after = JSON.parse(readFileSync(library, "utf8")) as { entries: readonly unknown[] };
  assert.equal(after.entries.length, 1);
  rmSync(base, { recursive: true, force: true });
});

test("the package lists Windows and macOS for both architectures", () => {
  const pkg = packageJson();
  assert.deepEqual(pkg.os, ["win32", "darwin"]);
  assert.deepEqual(pkg.cpu, ["x64", "arm64"]);
  assert.equal(manifestArchitecture, "universal");
});
