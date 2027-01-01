import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import test from "node:test";
import { sources } from "../scripts/payload-sources.ts";

const roots = ["src/adapters/t3/requests.ts", "src/adapters/t3/full-team.ts"];
const retiredRunEngine = "adapters/t3/orchestra.js";
const imports = /^(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm;

function reachable(start: string, found = new Set<string>()) {
  if (found.has(start) || !existsSync(start)) return found;
  found.add(start);
  for (const [, specifier] of readFileSync(start, "utf8").matchAll(imports)) {
    if (!specifier.startsWith(".")) continue;
    reachable(join(dirname(start), specifier), found);
  }
  return found;
}

function posix(path: string) {
  return path.split(sep).join("/");
}

test("the payload carries every module a workflow shim loads at run time", () => {
  const shipped = new Set(Object.values(sources));
  const missing = [...new Set(roots.flatMap((root) => [...reachable(root)]))]
    .map((path) => posix(path))
    .filter((path) => !shipped.has("dist/" + path.replace(/\.ts$/, ".js")))
    .sort();
  assert.deepEqual(missing, []);
});

test("the payload carries every file the shims name directly", () => {
  const shim = readFileSync("scripts/setup-host.ts", "utf8");
  const named = [...shim.matchAll(/url\(([^)]*)\)/g)].map(([, args]) =>
    [...args.matchAll(/"([^"]+)"/g)].map(([, part]) => part).join("/"),
  );
  assert.ok(named.length > 0);
  const shipped = new Set(Object.keys(sources));
  const missing = named
    .filter((path) => path !== retiredRunEngine && !shipped.has("lib/" + path))
    .sort();
  assert.deepEqual(missing, []);
});

test("the payload leaves the 2.0 run engine out, so its workflow is no longer registered", () => {
  const workflow = readFileSync("scripts/setup-host.ts", "utf8");
  assert.ok(workflow.includes('needs: "lib/' + retiredRunEngine + '"'));
  assert.equal("lib/" + retiredRunEngine in sources, false);
});

test("the payload leaves the save workflow out, so no question is asked outside the thread", () => {
  const workflow = readFileSync("scripts/setup-host.ts", "utf8");
  assert.ok(workflow.includes('needs: "bin/orchestra-save.mjs"'));
  assert.deepEqual(
    ["bin/orchestra-save.mjs", "start-save.cmd"].filter((path) => path in sources),
    [],
  );
});

test("the payload carries the conductor command, its launcher and its instructions", () => {
  const wanted = [
    "bin/orchestra-run.cjs",
    "orchestra-run.cmd",
    "orchestra-run",
    "orchestra-lib",
    "start",
    "conduct.md",
  ];
  assert.deepEqual(
    wanted.filter((path) => !(path in sources)),
    [],
  );
  const missing = wanted.map((path) => sources[path]).filter((source) => !existsSync(source));
  assert.deepEqual(missing, [], "run npm run cli:build before the tests");
});

test("POSIX launchers are LF shell scripts with a /bin/sh shebang", () => {
  for (const file of ["extension/orchestra-run", "extension/orchestra-lib", "extension/start"]) {
    const text = readFileSync(file, "utf8");
    assert.ok(text.startsWith("#!/bin/sh\n"), file);
    assert.equal(text.includes("\r"), false, file);
    if (process.platform !== "win32") assert.notEqual(statSync(file).mode & 0o111, 0, file);
  }
});

test("the interface build, the readiness check and the designer call agree on conduct.md", () => {
  const build = readFileSync("extension/interface/build.mjs", "utf8");
  const ready = readFileSync("scripts/setup-host.ts", "utf8");
  const send = readFileSync("extension/interface/orchestra/useOrchestraSend.ts", "utf8");
  assert.ok(build.includes('option("entry", join(here, "..", "conduct.md"))'));
  assert.ok(ready.includes('join(places.root, "versions", version, "conduct.md")'));
  assert.ok(send.includes('orchestraEntry.replace(/conduct\\.md$/, "designer.md")'));
});

test("the designer is told to name every agent with its role", () => {
  const designer = readFileSync("extension/designer.md", "utf8");
  assert.ok(designer.includes("`<person name> (<role title>)`"));
  assert.ok(designer.includes("Never write a person name alone."));
  assert.ok(designer.includes("No two agents share a name"));
});

test("no payload entry is listed twice", () => {
  const paths = Object.values(sources);
  assert.equal(new Set(paths).size, paths.length);
});

test("the payload carries the library CLI bundle and its launcher", () => {
  const wanted = ["bin/orchestra-lib.cjs", "orchestra-lib.cmd"];
  const shipped = Object.entries(sources).filter(([path]) => wanted.includes(path));
  assert.deepEqual(
    shipped.map(([path]) => path).sort(),
    [...wanted].sort(),
    "the payload must list both the bundle and its launcher",
  );
  const missing = shipped.filter(([, source]) => !existsSync(source)).map(([, source]) => source);
  assert.deepEqual(missing, [], "run npm run cli:build before the tests");
});

test("the payload carries every file of the composer interface", () => {
  const folder = "extension/interface/orchestra";
  const listed = new Set(Object.values(sources));
  const missing = readdirSync(folder)
    .map((name) => folder + "/" + name)
    .filter((path) => !listed.has(path));
  assert.deepEqual(missing, []);
});

test("the conductor prompt names the POSIX and Windows launchers for every command", () => {
  const conduct = readFileSync("extension/conduct.md", "utf8");
  for (const command of ["resume", "stop", "start", "bind", "submit", "answer"]) {
    assert.match(conduct, new RegExp("orchestra-run " + command + " "), command);
    assert.match(conduct, new RegExp("orchestra-run\\.cmd " + command + " "), command);
  }
  assert.match(conduct, /orchestra-run submit <ticket> <step> --failed/);
  assert.match(conduct, /orchestra-run\.cmd submit <ticket> <step> --failed/);
});
