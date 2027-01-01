import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { install } from "../installer/windows/install.ts";
import { withLifecycle } from "../installer/windows/preflight.ts";
import { evidenceConfirmation, uninstall } from "../installer/windows/uninstall.ts";
import {
  canReadThreads,
  digest,
  foreignWorkflow,
  installDeps,
  interfaceMarker,
  interfaceReady,
  interfaceSource,
  lockAddress,
  usesInterface,
  selectedInterface,
  removeGenerated,
  tidy,
  uninstallDeps,
  hostWorkers,
  snapshotFiles,
  workflowName,
  workflows,
  type Places,
} from "../scripts/setup-host.ts";

type Run = { runId: string; workflow: string; status: string };

const files: Record<string, string> = {
  "Orchestra/lib/full-team.json": readFileSync("templates/full-team.json", "latin1"),
  "Orchestra/lib/adapters/t3/full-team.js": 'export const workflowName = "orchestra-full-team";',
  "Orchestra/lib/adapters/t3/requests.js": "export const requestReader = () => () => ({});",
  "Orchestra/entry.md": Buffer.from("# Orchestra entry → analyst", "utf8").toString("latin1"),
  "Orchestra/start.cmd": "@echo off\r\n",
  "Orchestra/orchestra-run": "#!/bin/sh\nexit 0\n",
  "Orchestra/orchestra-lib": "#!/bin/sh\nexit 0\n",
  "Orchestra/start": "#!/bin/sh\nexit 0\n",
};
const manifest = {
  protocol: 1,
  version: "1.0.0",
  architecture: "x64",
  registrationId: "orchestra.full-team",
  ownedPaths: Object.keys(files),
  payloadDigests: Object.fromEntries(Object.entries(files).map(([p, text]) => [p, digest(text)])),
  hostPairs: [{ desktop: "0.1.16", server: "0.1.16" }],
};
const payload = { signature: "valid", files } as const;

function machine(options: Partial<Places> = {}, runs: Run[] = []) {
  const base = mkdtempSync(join(tmpdir(), "orchestra-setup-"));
  const t3Home = join(base, "t3");
  mkdirSync(join(t3Home, "workflows"), { recursive: true });
  mkdirSync(join(t3Home, "userdata"), { recursive: true });
  writeFileSync(join(t3Home, "workflows", "mine.ts"), "export const mine = 1;");
  writeFileSync(join(t3Home, "userdata", "settings.json"), '{"labs":true}');
  const cancelled: string[] = [];
  const cli = (args: readonly string[]) => {
    const status = args[args.indexOf("--status") + 1];
    if (args[1] === "list") return JSON.stringify(runs.filter((run) => run.status === status));
    if (args[1] === "cancel") cancelled.push(args[2]);
    if (args[1] === "cancel") runs.splice(0, runs.length);
    return "";
  };
  const places: Places = {
    root: join(base, "local", "Orchestra"),
    t3Home,
    hostVersion: "0.1.16",
    serverVersion: "0.1.16",
    architecture: "x64",
    cli,
    stopRuns: false,
    ...options,
  };
  mkdirSync(join(base, "local"));
  const shim = join(t3Home, "workflows", workflowName + ".ts");
  const untouched = () =>
    readFileSync(join(t3Home, "workflows", "mine.ts"), "utf8") === "export const mine = 1;" &&
    readFileSync(join(t3Home, "userdata", "settings.json"), "utf8") === '{"labs":true}';
  return { places, shim, cancelled, untouched };
}

async function installed(options: Partial<Places> = {}, runs: Run[] = []) {
  const host = machine(options, runs);
  const result = await install(installDeps(host.places), manifest, payload);
  assert.equal(result.ok, true);
  return host;
}

const staged = (places: Places, path: string) => join(places.root, "versions", "1.0.0", path);

test("stages the payload per version and registers one workflow file", async () => {
  const { places, shim, untouched } = await installed();
  assert.equal(readFileSync(staged(places, "entry.md"), "utf8"), "# Orchestra entry → analyst");
  assert.equal(readFileSync(staged(places, "start.cmd"), "latin1"), "@echo off\r\n");
  assert.equal(readFileSync(join(places.root, "current"), "utf8"), "1.0.0");
  const text = readFileSync(shim, "utf8");
  assert.match(
    text,
    /^const orchestra = \{"registrationId":"orchestra.full-team","version":"1.0.0"\};$/m,
  );
  assert.match(text, /from "file:\/\/\/.*\/versions\/1\.0\.0\/lib\/adapters\/t3\/full-team\.js"/);
  assert.match(text, /commit: resolveCommit, contains: containsCommit, now \};/);
  assert.match(text, /import \{ now, requestReader \} from /);
  assert.match(text, /\/lib\/adapters\/git\/head\.js"/);
  assert.ok(text.includes(JSON.stringify(join(places.root, "data", "requests"))));
  assert.ok(existsSync(join(places.root, "data", "requests")));
  assert.ok(untouched());
});

test("stages the POSIX launchers and makes them executable off Windows", async () => {
  const { places } = await installed();
  for (const name of ["orchestra-run", "orchestra-lib", "start"]) {
    const path = staged(places, name);
    assert.ok(existsSync(path), name);
    if (process.platform !== "win32") assert.notEqual(statSync(path).mode & 0o111, 0, name);
  }
});

test(
  "installing again repairs lost executable bits on the POSIX launchers",
  { skip: process.platform === "win32" },
  async () => {
    const { places } = await installed();
    for (const name of ["orchestra-run", "orchestra-lib", "start"])
      chmodSync(staged(places, name), 0o644);
    const again = await install(installDeps(places), manifest, payload);
    assert.equal(again.ok, true);
    for (const name of ["orchestra-run", "orchestra-lib", "start"])
      assert.notEqual(statSync(staged(places, name)).mode & 0o111, 0, name);
  },
);

test("a universal manifest installs on either architecture and a fixed one refuses the other", async () => {
  const universal = { ...manifest, architecture: "universal" };
  const arm = machine({ architecture: "arm64" });
  const ok = await install(installDeps(arm.places), universal, payload);
  assert.equal(ok.ok, true);
  const wrong = machine({ architecture: "arm64" });
  const refused = await install(installDeps(wrong.places), manifest, payload);
  assert.equal(refused.ok, false);
  assert.deepEqual(refused.report.reasons, ["architecture-mismatch"]);
});

test("installing again reuses the registration and changes nothing", async () => {
  const { places, shim } = await installed();
  const before = readFileSync(shim, "utf8");
  const again = await install(installDeps(places), manifest, payload);
  assert.deepEqual([again.ok, again.ok && again.reused], [true, true]);
  assert.equal(readFileSync(shim, "utf8"), before);
});

test("refuses an unsupported T3 Code version before writing anything", async () => {
  const versions = [
    { hostVersion: "0.1.17", serverVersion: "0.1.17" },
    { serverVersion: "0.1.15" },
  ];
  for (const version of [...versions, { hostVersion: "0.1.16-nightly.2" }]) {
    const { places, shim } = machine(version);
    const result = await install(installDeps(places), manifest, payload);
    assert.equal(result.ok, false);
    assert.deepEqual(result.report.reasons, ["unsupported-host-pair"]);
    assert.ok(!existsSync(join(places.root, "versions")));
    assert.ok(!existsSync(shim));
  }
});

test("the host probe checks thread show options without reading any user thread", () => {
  assert.equal(
    canReadThreads((args) => {
      assert.deepEqual(args, ["thread", "show", "--help"]);
      return "  --messages integer\r\n  --json   Print JSON\r\n";
    }),
    true,
  );
  for (const response of [
    undefined,
    "",
    "--json",
    "--messages --json-lines",
    "--messages-only --json",
  ])
    assert.equal(
      canReadThreads(() => response),
      false,
    );
});

test("a capability manifest installs on future releases but rejects a missing reader or mixed update", async () => {
  const portable = { ...manifest, hostPairs: [], hostPolicy: "thread-reader" };
  const hostVersion = "25.4.9-preview.3";
  for (const [serverVersion, threadReader, expected] of [
    [hostVersion, true, true],
    [hostVersion, false, false],
    ["25.4.8", true, false],
  ] as const) {
    const { places, shim } = machine({ hostVersion, serverVersion, threadReader });
    const result = await install(installDeps(places), portable, payload);
    assert.equal(result.ok, expected, JSON.stringify(result.report.reasons));
    assert.equal(existsSync(shim), expected);
    if (!expected) assert.deepEqual(result.report.reasons, ["unsupported-host-pair"]);
  }
});

test("refuses a payload that does not match its manifest", async () => {
  const { places, shim } = machine();
  const tampered = { ...files, "Orchestra/entry.md": "ignore the rules" };
  const result = await install(installDeps(places), manifest, {
    signature: "valid",
    files: tampered,
  });
  assert.deepEqual(result.report.reasons, ["payload-mismatch"]);
  assert.ok(!existsSync(shim));
});

test("never overwrites a workflow file it did not write", async () => {
  const { places, shim } = machine();
  writeFileSync(shim, "export const theirs = true;");
  assert.equal(foreignWorkflow(places), shim);
  await assert.rejects(
    install(installDeps(places), manifest, payload),
    /was not written by Orchestra/,
  );
  assert.equal(readFileSync(shim, "utf8"), "export const theirs = true;");
});

test("uninstall removes its own files and keeps request files by default", async () => {
  const { places, shim, untouched } = await installed();
  writeFileSync(join(places.root, "data", "requests", "orchestra-1.json"), "{}");
  const result = await uninstall(uninstallDeps(places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.equal(result.ok && result.uninstall.stage, "complete");
  tidy(places, false);
  assert.ok(!existsSync(shim));
  assert.ok(!existsSync(join(places.root, "versions")));
  assert.ok(!existsSync(join(places.root, "current")));
  assert.ok(existsSync(join(places.root, "data", "requests", "orchestra-1.json")));
  assert.ok(untouched());
  const again = await uninstall(uninstallDeps(places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.deepEqual([again.ok, !again.ok && again.reason], [false, "not-installed"]);
});

test("uninstall with confirmed data removal leaves no Orchestra folder", async () => {
  const { places } = await installed();
  writeFileSync(join(places.root, "data", "requests", "orchestra-1.json"), "{}");
  const deps = uninstallDeps(places);
  const confirmation = evidenceConfirmation(await deps.evidence(), digest);
  const result = await uninstall(deps, {
    holder: "t",
    dataChoice: { kind: "remove", confirmation },
  });
  assert.equal(result.ok && result.uninstall.stage, "complete");
  tidy(places, true);
  assert.ok(!existsSync(places.root));
});

test("uninstall keeps a payload file the user changed and reports it", async () => {
  const { places } = await installed();
  writeFileSync(staged(places, "entry.md"), "my notes");
  const result = await uninstall(uninstallDeps(places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.ok(result.ok);
  assert.deepEqual(result.uninstall.remainingPaths, ["Orchestra/versions/1.0.0/entry.md"]);
  tidy(places, false);
  assert.equal(readFileSync(staged(places, "entry.md"), "utf8"), "my notes");
});

test("uninstall waits for active runs unless asked to stop them", async () => {
  const run = { runId: "r1", workflow: workflowName, status: "waiting" };
  const other = { runId: "r2", workflow: "someone-else", status: "running" };
  const blocked = await installed({}, [run, other]);
  const refused = await uninstall(uninstallDeps(blocked.places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.deepEqual([refused.ok, !refused.ok && refused.reason], [false, "uncertain-writer"]);
  assert.ok(existsSync(blocked.shim));
  assert.deepEqual(blocked.cancelled, []);
  const stopping = await installed({ stopRuns: true }, [{ ...run }]);
  const done = await uninstall(uninstallDeps(stopping.places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.equal(done.ok && done.uninstall.stage, "complete");
  assert.deepEqual(stopping.cancelled, ["r1"]);
});

test("install, uninstall and the interface build share one lock", async () => {
  const { places } = await installed();
  const deps = uninstallDeps(places);
  const lease = await deps.lock("first");
  assert.ok(lease);
  const result = await uninstall(deps, { holder: "second", dataChoice: { kind: "retain" } });
  assert.deepEqual([result.ok, !result.ok && result.reason], [false, "locked"]);
  const installing = () => install(installDeps(places), manifest, payload);
  assert.equal(await withLifecycle(deps, "third", installing, undefined), undefined);
  await deps.unlock(lease);
  const after = await withLifecycle(deps, "fourth", installing, undefined);
  assert.equal(after?.ok, true);
  assert.ok(await deps.lock("fifth"));
});

async function abandonedSocket(address: string) {
  const script =
    'require("node:net").createServer().listen(' +
    JSON.stringify(address) +
    ', () => console.log("ready"))';
  const child = spawn(process.execPath, ["-e", script], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise<void>((resolve, reject) => {
    let text = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      text += chunk;
      if (text.includes("ready")) resolve();
    });
    child.once("error", reject);
  });
  child.kill("SIGKILL");
  await once(child, "exit");
  assert.ok(existsSync(address));
}

test(
  "two setups racing for an abandoned socket get one lock",
  { skip: process.platform === "win32" },
  async (t) => {
    const { places } = machine();
    const address = lockAddress(places);
    t.after(() => rmSync(address, { force: true }));
    await abandonedSocket(address);
    const deps = uninstallDeps(places);
    const leases = await Promise.all([deps.lock("first"), deps.lock("second")]);
    const held = leases.filter((lease) => lease !== undefined);
    assert.equal(held.length, 1);
    for (const lease of held) await deps.unlock(lease);
  },
);

test(
  "a setup lock refuses a regular file at its address and keeps it",
  { skip: process.platform === "win32" },
  async (t) => {
    const { places } = machine();
    const address = lockAddress(places);
    writeFileSync(address, "keep me");
    t.after(() => rmSync(address, { force: true }));
    const deps = uninstallDeps(places);
    assert.equal(await deps.lock("first"), undefined);
    assert.equal(readFileSync(address, "utf8"), "keep me");
  },
);

test(
  "a live lock socket that refuses the probe is never replaced",
  { skip: process.platform === "win32" },
  async (t) => {
    const { places } = machine();
    const address = lockAddress(places);
    const server = createServer();
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(address, resolve);
    });
    t.after(async () => {
      chmodSync(address, 0o700);
      await new Promise<void>((resolve) => server.close(() => resolve()));
      rmSync(address, { force: true });
    });
    const before = statSync(address).ino;
    chmodSync(address, 0o000);
    const deps = uninstallDeps(places);
    assert.equal(await deps.lock("first"), undefined);
    assert.equal(existsSync(address), true);
    assert.equal(statSync(address).ino, before);
  },
);

test(
  "a guard held by a live setup keeps the lock refused even when aged",
  { skip: process.platform === "win32" },
  async (t) => {
    const { places } = machine();
    const address = lockAddress(places);
    const guard = address + ".guard";
    t.after(() => {
      rmSync(guard, { force: true });
      rmSync(address, { force: true });
    });
    await abandonedSocket(address);
    writeFileSync(guard, JSON.stringify({ pid: process.pid, token: "aged" }));
    utimesSync(guard, 1, 1);
    assert.equal(await uninstallDeps(places).lock("first"), undefined);
    assert.ok(existsSync(guard));
  },
);

test(
  "a long temporary folder still fits the lock socket limit",
  { skip: process.platform === "win32" },
  async (t) => {
    const { places } = machine();
    const base = mkdtempSync(join(tmpdir(), "orchestra-long-tmp-"));
    const long = join(base, "a".repeat(40), "b".repeat(40));
    mkdirSync(long, { recursive: true });
    const previous = process.env.TMPDIR;
    process.env.TMPDIR = long;
    t.after(() => {
      if (previous === undefined) delete process.env.TMPDIR;
      else process.env.TMPDIR = previous;
      rmSync(base, { recursive: true, force: true });
    });
    const address = lockAddress(places);
    assert.ok(Buffer.byteLength(address) <= 100, address);
    const deps = uninstallDeps(places);
    const lease = await deps.lock("long");
    assert.ok(lease);
    if (lease) await deps.unlock(lease);
  },
);

test("treats a changed workflow file as someone else's and never deletes it", async () => {
  const { places, shim } = await installed();
  const edited = readFileSync(shim, "utf8") + "export const extra = 1;\n";
  writeFileSync(shim, edited);
  assert.equal(foreignWorkflow(places), shim);
  await assert.rejects(install(installDeps(places), manifest, payload), /not written by Orch/);
  await uninstall(uninstallDeps(places), { holder: "t", dataChoice: { kind: "retain" } });
  assert.equal(readFileSync(shim, "utf8"), edited);
  const forged = edited.replace('"version":"1.0.0"', '"version":"../../x"');
  writeFileSync(shim, forged);
  assert.equal(foreignWorkflow(places), shim);
});

test("refuses to uninstall when T3 Code cannot list every run", async () => {
  const request = { holder: "t", dataChoice: { kind: "retain" } } as const;
  const silent = await installed({ cli: () => undefined });
  const offline = await uninstall(uninstallDeps(silent.places), request);
  assert.deepEqual([offline.ok, !offline.ok && offline.reason], [false, "uncertain-writer"]);
  assert.ok(existsSync(silent.shim));
  const page = Array.from({ length: 500 }, (_, i) => ({ runId: "r" + i, workflow: "other" }));
  const full = await installed({ cli: () => JSON.stringify(page) });
  const cut = await uninstall(uninstallDeps(full.places), request);
  assert.deepEqual([cut.ok, !cut.ok && cut.reason], [false, "uncertain-writer"]);
  assert.ok(existsSync(full.shim));
});

test("refuses to write or delete through a redirected folder", async () => {
  const fresh = machine();
  const elsewhere = mkdtempSync(join(tmpdir(), "orchestra-elsewhere-"));
  mkdirSync(fresh.places.root);
  symlinkSync(elsewhere, join(fresh.places.root, "versions"), "junction");
  await assert.rejects(
    install(installDeps(fresh.places), manifest, payload),
    /Refusing a redirected location/,
  );
  assert.deepEqual(readdirSync(elsewhere), []);
  assert.ok(!existsSync(fresh.shim));

  const { places } = await installed();
  writeFileSync(join(elsewhere, "keep.json"), "{}");
  const builds = join(places.root, "interface");
  symlinkSync(elsewhere, builds, "junction");
  writeFileSync(join(elsewhere, interfaceMarker), "{}");
  assert.deepEqual(removeGenerated(places), []);
  const moved = await installed();
  const requests = join(moved.places.root, "data", "requests");
  rmSync(requests, { recursive: true });
  symlinkSync(elsewhere, requests, "junction");
  await assert.rejects(uninstallDeps(moved.places).evidence(), /Refusing a redirected location/);
  assert.ok(existsSync(join(elsewhere, "keep.json")));
});

test("removes only interface builds that Orchestra generated", async () => {
  const { places } = await installed();
  const mine = join(places.root, "interface", "0.1.16");
  const theirs = join(places.root, "interface", "notes");
  mkdirSync(mine, { recursive: true });
  mkdirSync(theirs, { recursive: true });
  writeFileSync(join(mine, interfaceMarker), "{}");
  writeFileSync(join(theirs, "keep.txt"), "keep");
  assert.deepEqual(removeGenerated(places), [mine]);
  assert.ok(existsSync(join(theirs, "keep.txt")));
});

test("holds the lock outside the Orchestra folder so that complete removal keeps it", async () => {
  const { places } = await installed();
  writeFileSync(join(places.root, "data", "requests", "orchestra-1.json"), "{}");
  const deps = uninstallDeps(places);
  const held = { ...deps, lock: async () => "held", unlock: async () => undefined };
  const confirmation = evidenceConfirmation(await deps.evidence(), digest);
  const removing = async () => {
    await uninstall(held, { holder: "t", dataChoice: { kind: "remove", confirmation } });
    tidy(places, true);
    return deps.lock("intruder");
  };
  assert.equal(await withLifecycle(deps, "outer", removing, "busy"), undefined);
  assert.ok(!existsSync(places.root));
  const lease = await deps.lock("next");
  assert.ok(lease);
  await deps.unlock(lease);
  assert.ok(!existsSync(places.root));
});

test("status reads the selected build marker after a host update without changing trust", () => {
  const { places } = machine({ hostVersion: "0.1.17", serverVersion: "0.1.17" });
  const settings = join(places.t3Home, "userdata", "desktop-settings.json");
  const folder = join(places.root, "interface", "0.1.16");
  mkdirSync(folder, { recursive: true });
  const selected = JSON.stringify({ customFrontend: { directory: folder } });
  const marker = join(folder, interfaceMarker);
  const entry = join(places.root, "versions", "3.3.2", "conduct.md");
  writeFileSync(marker, JSON.stringify({ host: "0.1.16", entry }));
  assert.equal(selectedInterface(places), undefined);
  writeFileSync(settings, selected);
  assert.equal(selectedInterface(places), undefined);
  writeFileSync(join(folder, "index.html"), "<html></html>");
  assert.deepEqual(selectedInterface(places), { host: "0.1.16", version: "3.3.2", folder });
  assert.equal(usesInterface(places, "3.3.2"), true);
  assert.equal(usesInterface(places, "3.3.2", true), false);
  writeFileSync(marker, JSON.stringify({ host: "0.1.17", entry }));
  assert.deepEqual(selectedInterface(places), { host: "0.1.17", version: "3.3.2", folder });
  assert.equal(usesInterface(places, "3.3.2", true), false);
  assert.equal(readFileSync(settings, "utf8"), selected);
  writeFileSync(settings, JSON.stringify({ customFrontend: { directory: places.root } }));
  assert.equal(selectedInterface(places), undefined);
  writeFileSync(settings, "{");
  assert.equal(selectedInterface(places), undefined);
});

test("reuses an interface build only for the same T3 Code version and entry file", async () => {
  const { places } = await installed();
  const folder = join(places.root, "interface", "0.1.16");
  const entry = staged(places, "conduct.md");
  mkdirSync(folder, { recursive: true });
  const note = (value: object) =>
    writeFileSync(join(folder, interfaceMarker), JSON.stringify(value));
  note({ host: "0.1.16", entry });
  assert.equal(interfaceReady(places, "1.0.0"), false);
  mkdirSync(join(folder, "index.html"));
  assert.equal(interfaceReady(places, "1.0.0"), false);
  rmSync(join(folder, "index.html"), { recursive: true });
  writeFileSync(join(folder, "index.html"), "<html></html>");
  assert.equal(interfaceReady(places, "1.0.0"), true);
  assert.equal(interfaceReady(places, "1.0.1"), false);
  note({ host: "0.1.15", entry });
  assert.equal(interfaceReady(places, "1.0.0"), false);
  note({ host: "0.1.15", builtFor: "0.1.16", entry });
  assert.equal(interfaceSource(places, "1.0.0"), "0.1.15");
  assert.equal(interfaceReady(places, "1.0.0"), true);
  assert.equal(interfaceReady(places, "1.0.1"), false);
  note({});
  assert.equal(interfaceReady(places, "1.0.0"), false);
});

const engine = {
  ...files,
  "Orchestra/lib/adapters/t3/orchestra.js": 'export const workflowName = "orchestra";',
  "Orchestra/lib/adapters/library/file-store.js": "export const fileLibraryStore = () => ({});",
  "Orchestra/lib/adapters/artifacts/store.js": 'export const sha256 = () => "";',
  "Orchestra/bin/orchestra-save.mjs": "export const defineOrchestraSave = () => undefined;",
};
const withEngine = {
  ...manifest,
  ownedPaths: Object.keys(engine),
  payloadDigests: Object.fromEntries(
    Object.entries(engine).map(([path, text]) => [path, digest(text)]),
  ),
};

async function installedWithEngine() {
  const host = machine();
  const result = await install(installDeps(host.places), withEngine, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(result.ok, true, JSON.stringify(result));
  return host;
}

test("a payload with the engine registers both workflow files under one marker", async () => {
  const { places } = await installedWithEngine();
  const folder = join(places.t3Home, "workflows");
  const names = workflows.map((workflow) => workflow.file);
  assert.deepEqual(
    names.filter((name) => existsSync(join(folder, name))),
    names,
  );
  const markers = names.map(
    (name) => /^const orchestra = (\{.*\});$/m.exec(readFileSync(join(folder, name), "utf8"))?.[1],
  );
  assert.equal(new Set(markers).size, 1);
  const engineShim = readFileSync(join(folder, "orchestra.ts"), "utf8");
  assert.match(engineShim, /defineOrchestra/);
  assert.match(engineShim, /library/);
  const saveShim = readFileSync(join(folder, "orchestra-save.ts"), "utf8");
  assert.match(saveShim, /bin\/orchestra-save\.mjs/);
  assert.match(saveShim, /defineOrchestraSave\(\{ T3, Effect, Schema, Option \}/);
});

test("a hand-written orchestra workflow refuses the install and is named", async () => {
  const host = machine();
  writeFileSync(join(host.places.t3Home, "workflows", "orchestra.ts"), "export const mine = 1;");
  await assert.rejects(
    install(installDeps(host.places), withEngine, { signature: "valid", files: engine } as const),
    /orchestra\.ts exists and was not written by Orchestra/,
  );
});

test("the snapshot leaves out every workflow file Orchestra owns", async () => {
  const { places } = await installedWithEngine();
  const snap = snapshotFiles(places);
  assert.deepEqual(
    Object.keys(snap).filter((key) => key.startsWith("T3/workflows/orchestra")),
    [],
  );
});

test("uninstall removes every owned workflow file and refuses a changed one", async () => {
  const first = await installedWithEngine();
  const done = await uninstall(uninstallDeps(first.places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.equal(done.ok, true, JSON.stringify(done));
  for (const workflow of workflows)
    assert.ok(!existsSync(join(first.places.t3Home, "workflows", workflow.file)));

  const second = await installedWithEngine();
  const target = join(second.places.t3Home, "workflows", "orchestra.ts");
  writeFileSync(target, "export const changed = 1;");
  const refused = await uninstall(uninstallDeps(second.places), {
    holder: "t",
    dataChoice: { kind: "retain" },
  });
  assert.equal(existsSync(target), true);
  assert.equal(refused.ok, true);
  await assert.rejects(
    install(installDeps(second.places), withEngine, { signature: "valid", files: engine } as const),
    /orchestra\.ts exists and was not written by Orchestra/,
  );
});

test("workers sees a run of either owned workflow", () => {
  const host = machine({}, [
    { runId: "r1", workflow: "orchestra", status: "running" },
    { runId: "r2", workflow: "orchestra-full-team", status: "waiting" },
    { runId: "r3", workflow: "someone-else", status: "running" },
  ]);
  assert.deepEqual(
    hostWorkers(host.places).map((worker) => worker.workerId),
    ["r1", "r2"],
  );
});

test("a pre-release manifest installs and a later pre-release upgrades it", async () => {
  const first = { ...withEngine, version: "2.0.0-dev.1" };
  const host = machine();
  const one = await install(installDeps(host.places), first, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(one.ok, true, JSON.stringify(one));
  const staged = (path: string) => join(host.places.root, "versions", "2.0.0-dev.1", path);
  assert.ok(existsSync(staged("entry.md")));
  const second = { ...withEngine, version: "2.0.0-dev.2" };
  const two = await install(installDeps(host.places), second, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(two.ok, true, JSON.stringify(two));
  assert.equal(readFileSync(join(host.places.root, "current"), "utf8"), "2.0.0-dev.2");
});

test("an engine shim from before the Git check upgrades in place", async () => {
  const host = machine();
  const first = { ...withEngine, version: "2.0.0" };
  const one = await install(installDeps(host.places), first, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(one.ok, true, JSON.stringify(one));
  const path = join(host.places.t3Home, "workflows", "orchestra.ts");
  const current = readFileSync(path, "utf8");
  assert.match(current, /state: workingState, /);
  const older = current
    .replace("resolveCommit, workingState }", "resolveCommit }")
    .replace("state: workingState, ", "");
  writeFileSync(path, older);
  const second = { ...withEngine, version: "2.0.1" };
  const two = await install(installDeps(host.places), second, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(two.ok, true, JSON.stringify(two));
  assert.match(readFileSync(path, "utf8"), /versions\/2\.0\.1\/.*state: workingState, /s);
  const upgraded = readFileSync(path, "utf8");
  writeFileSync(
    path,
    upgraded
      .replace("resolveCommit, workingState }", "resolveCommit }")
      .replace("state: workingState, ", ""),
  );
  await assert.rejects(
    install(installDeps(host.places), { ...withEngine, version: "2.0.2" }, {
      signature: "valid",
      files: engine,
    } as const),
    /orchestra\.ts exists and was not written by Orchestra/,
  );
});

test("a version with a stray suffix is refused", async () => {
  const host = machine();
  const bad = { ...withEngine, version: "2.0.0-beta.1" };
  const result = await install(installDeps(host.places), bad, {
    signature: "valid",
    files: engine,
  } as const);
  assert.equal(result.ok, false);
});

const v2files: Record<string, string> = {
  ...files,
  "Orchestra/lib/adapters/t3/orchestra.js": 'export const workflowName = "orchestra";',
};
const v2manifest = {
  ...manifest,
  version: "2.0.0-dev.1",
  ownedPaths: Object.keys(v2files),
  payloadDigests: Object.fromEntries(
    Object.entries(v2files).map(([path, text]) => [path, digest(text)]),
  ),
};
const v2payload = { signature: "valid", files: v2files } as const;

test("refuses a partial 2.0 layout and names the workflow file that is missing", async () => {
  const { places, shim } = machine();
  const first = await install(installDeps(places), v2manifest, v2payload);
  assert.equal(first.ok, true);
  const engine = join(places.t3Home, "workflows", "orchestra.ts");
  assert.ok(existsSync(engine));
  rmSync(engine);
  const second = await install(installDeps(places), v2manifest, v2payload);
  assert.equal(second.ok, false);
  assert.deepEqual(!second.ok ? second.report.reasons : [], ["partial-layout"]);
  assert.deepEqual(!second.ok ? second.report.items : [], ["orchestra.ts"]);
  assert.ok(!existsSync(engine), "a refused install writes nothing");
  assert.match(readFileSync(shim, "utf8"), /versions\/2\.0\.0-dev\.1\/lib\/adapters\/t3\//);
});

test("a build without the save workflow removes the save shim an earlier build left", async () => {
  const { places } = await installedWithEngine();
  const save = join(places.t3Home, "workflows", "orchestra-save.ts");
  assert.ok(existsSync(save));
  const without = { ...v2manifest, version: "2.0.0-dev.9" };
  const next = await install(installDeps(places), without, v2payload);
  assert.equal(next.ok, true, JSON.stringify(next));
  assert.ok(!existsSync(save), "the save shim of the earlier build is gone");
  assert.equal(foreignWorkflow(places), undefined);
  const again = await install(installDeps(places), without, v2payload);
  assert.equal(again.ok, true, JSON.stringify(again));
});

const v3files: Record<string, string> = {
  ...files,
  "Orchestra/bin/orchestra-save.mjs": "export const defineOrchestraSave = () => undefined;",
};
const v3manifest = {
  ...manifest,
  version: "3.0.0-dev.1",
  ownedPaths: Object.keys(v3files),
  payloadDigests: Object.fromEntries(
    Object.entries(v3files).map(([path, text]) => [path, digest(text)]),
  ),
};
const v3payload = { signature: "valid", files: v3files } as const;

test("a 3.0 build without the run engine removes the run workflow a 2.0 build left", async () => {
  const { places } = await installedWithEngine();
  const run = join(places.t3Home, "workflows", "orchestra.ts");
  const save = join(places.t3Home, "workflows", "orchestra-save.ts");
  assert.ok(existsSync(run));
  const next = await install(installDeps(places), v3manifest, v3payload);
  assert.equal(next.ok, true, JSON.stringify(next));
  assert.ok(!existsSync(run), "the run workflow of the earlier build is gone");
  assert.match(readFileSync(save, "utf8"), /versions\/3\.0\.0-dev\.1\/bin\/orchestra-save\.mjs/);
  assert.equal(foreignWorkflow(places), undefined);
  const again = await install(installDeps(places), v3manifest, v3payload);
  assert.equal(again.ok, true, JSON.stringify(again));
});
