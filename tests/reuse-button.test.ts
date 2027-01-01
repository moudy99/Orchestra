import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { buttonFingerprint } from "../extension/interface/fingerprint.mjs";
import { buildCall, quietCall } from "../extension/interface/orchestra/logic.ts";
import {
  activeEntry,
  frontendInUse,
  interfaceMarker,
  interfaceReady,
  removeGenerated,
  selectedInterface,
  snapshotFiles,
  usesInterface,
  writeActive,
  type Places,
} from "../scripts/setup-host.ts";
import { buildStep } from "../scripts/setup-ui.ts";

const activeFiles = [
  "conduct.md",
  "designer.md",
  "orchestra-run.cmd",
  "orchestra-lib.cmd",
  "orchestra-run",
  "orchestra-lib",
  "start",
  "bin/orchestra-run.cjs",
  "bin/orchestra-lib.cjs",
  "lib/full-team.v2.json",
  "lib/dev-squad.v2.json",
];
const buttonFiles = [
  "build.mjs",
  "fingerprint.mjs",
  "patches.mjs",
  "source.mjs",
  "orchestra/logic.ts",
  "orchestra/entry.ts",
];

function machine() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-reuse-"));
  const places: Places = {
    root: join(base, "Orchestra"),
    t3Home: join(base, "t3"),
    hostVersion: "0.1.17",
    serverVersion: "0.1.17",
    architecture: "x64",
    cli: () => "",
    stopRuns: false,
  };
  mkdirSync(join(places.t3Home, "userdata"), { recursive: true });
  return places;
}

function put(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function stage(places: Places, version: string, lineEnd = "\n") {
  const folder = join(places.root, "versions", version);
  for (const file of activeFiles) put(join(folder, file), version + " " + file);
  for (const file of buttonFiles)
    put(join(folder, "interface", file), "button " + file + lineEnd + "same" + lineEnd);
  return join(folder, "interface");
}

function select(places: Places, folder: string) {
  const settings = join(places.t3Home, "userdata", "desktop-settings.json");
  writeFileSync(settings, JSON.stringify({ customFrontend: { directory: folder } }));
}

function button(places: Places, note: object) {
  const folder = join(places.root, "interface", places.hostVersion);
  put(join(folder, "index.html"), "<html></html>");
  writeFileSync(join(folder, interfaceMarker), JSON.stringify({ host: "0.1.17", ...note }));
  return folder;
}

test("an upgrade keeps the selected button when the button code is unchanged", () => {
  const places = machine();
  const earlier = stage(places, "3.5.3");
  stage(places, "3.5.4", "\r\n");
  const fingerprint = buttonFingerprint(earlier);
  const folder = button(places, { entry: activeEntry(places), fingerprint });
  select(places, folder);
  assert.deepEqual(selectedInterface(places), { host: "0.1.17", fingerprint, folder });
  assert.equal(usesInterface(places, "3.5.4"), true);
  assert.equal(usesInterface(places, "3.5.4", true), true);
  assert.equal(interfaceReady(places, "3.5.4"), true);
  assert.equal(usesInterface(places, "3.6.0"), false);
  put(join(places.root, "versions", "3.5.4", "interface", "orchestra", "logic.ts"), "changed");
  assert.equal(usesInterface(places, "3.5.4"), false);
  assert.equal(interfaceReady(places, "3.5.4"), false);
  const later = stage(places, "3.5.5");
  assert.equal(usesInterface(places, "3.5.5"), true);
  put(join(later, "orchestra", "new.ts"), "added");
  assert.equal(usesInterface(places, "3.5.5"), false);
});

test("a button without a fingerprint or for another entry is rebuilt", () => {
  const places = machine();
  stage(places, "3.5.3");
  const folder = button(places, { entry: activeEntry(places) });
  select(places, folder);
  assert.equal(selectedInterface(places), undefined);
  assert.equal(interfaceReady(places, "3.5.3"), false);
  const elsewhere = join(places.root, "other", "conduct.md");
  const fingerprint = buttonFingerprint(join(places.root, "versions", "3.5.3", "interface"));
  button(places, { entry: elsewhere, fingerprint });
  assert.equal(selectedInterface(places), undefined);
  assert.equal(interfaceReady(places, "3.5.3"), false);
  button(places, { entry: join(places.root, "versions", "3.5.2", "conduct.md") });
  assert.equal(usesInterface(places, "3.5.2"), true);
  assert.equal(usesInterface(places, "3.5.3"), false);
});

test("the active folder holds the installed conductor and command files", () => {
  const places = machine();
  stage(places, "3.5.3");
  stage(places, "3.5.4");
  writeActive(places, "3.5.3");
  writeActive(places, "3.5.4");
  for (const file of activeFiles)
    assert.equal(readFileSync(join(places.root, "active", file), "utf8"), "3.5.4 " + file);
  assert.equal(activeEntry(places), join(places.root, "active", "conduct.md"));
  assert.equal(
    Object.keys(snapshotFiles(places)).some((key) => key.startsWith("Orchestra/active/")),
    false,
  );
  assert.ok(removeGenerated(places).includes(join(places.root, "active")));
  assert.equal(existsSync(join(places.root, "active")), false);
});

test("the active folder refuses a missing source file and leaves the earlier copy", () => {
  const places = machine();
  stage(places, "3.5.3");
  stage(places, "3.5.4");
  writeActive(places, "3.5.3");
  rmSync(join(places.root, "versions", "3.5.4", "designer.md"));
  assert.throws(() => writeActive(places, "3.5.4"));
  assert.equal(readFileSync(join(places.root, "active", "conduct.md"), "utf8"), "3.5.3 conduct.md");
});

test("uninstall sees a T3 Code frontend inside Orchestra's interface folder", () => {
  const places = machine();
  assert.equal(frontendInUse(places), undefined);
  const inside = join(places.root, "interface", "0.1.16");
  select(places, inside);
  assert.equal(frontendInUse(places), inside);
  select(places, join(places.root, "interface"));
  assert.equal(frontendInUse(places), join(places.root, "interface"));
  select(places, join(places.root, "interfaces", "0.1.16"));
  assert.equal(frontendInUse(places), undefined);
  select(places, join(tmpdir(), "my-frontend"));
  assert.equal(frontendInUse(places), undefined);
  writeFileSync(join(places.t3Home, "userdata", "desktop-settings.json"), "{");
  assert.equal(frontendInUse(places), undefined);
});

test("a button on the active entry still recognizes calls sent by earlier versions", () => {
  const root = "C:\\Users\\u\\AppData\\Local\\Orchestra";
  const entry = root + "\\active\\conduct.md";
  const request = "Fix the login";
  const call = (sent: string) =>
    buildCall({
      orchestration: "dev-squad",
      revision: 1,
      name: "Dev Squad",
      thread: "th-1",
      request,
      ticket: "orchestra-20261220-1104-5091",
      entry: sent,
      runtimeMode: "full-access",
    });
  const shown = { name: "Dev Squad", request };
  assert.deepEqual(quietCall(call(entry), entry), shown);
  assert.deepEqual(quietCall(call(root + "\\versions\\3.5.2\\conduct.md"), entry), shown);
  assert.equal(quietCall(call("C:\\elsewhere\\active\\conduct.md"), entry), null);
  assert.equal(quietCall(call(root + "\\versions\\3.5.2\\designer.md"), entry), null);
  const versioned = root + "\\versions\\3.5.2\\conduct.md";
  assert.deepEqual(quietCall(call(entry), versioned), shown);
});

test("a button on a macOS active entry recognizes calls from earlier versions", () => {
  const root = "/Users/u/Library/Application Support/Orchestra";
  const entry = root + "/active/conduct.md";
  const request = "Fix the login";
  const call = (sent: string) =>
    buildCall({
      orchestration: "dev-squad",
      revision: 1,
      name: "Dev Squad",
      thread: "th-1",
      request,
      ticket: "orchestra-20261220-1104-5091",
      entry: sent,
      runtimeMode: "full-access",
    });
  const shown = { name: "Dev Squad", request };
  assert.deepEqual(quietCall(call(entry), entry), shown);
  assert.deepEqual(quietCall(call(root + "/versions/3.5.2/conduct.md"), entry), shown);
  assert.equal(quietCall(call("/elsewhere/active/conduct.md"), entry), null);
  assert.equal(quietCall(call(root + "/versions/3.5.2/designer.md"), entry), null);
  assert.equal(quietCall(call(root + "/versions/../conduct.md"), entry), null);
  assert.equal(quietCall(call(root + "/versions/./conduct.md"), entry), null);
  assert.equal(quietCall(call(root + "/versions/3..2/conduct.md"), entry), null);
  assert.equal(
    quietCall(
      call("\\Users\\u\\Library\\Application Support\\Orchestra\\active\\conduct.md"),
      entry,
    ),
    null,
  );
  assert.equal(quietCall(call(root.replaceAll("/", "\\") + "\\active\\conduct.md"), entry), null);
  const versioned = root + "/versions/3.5.2/conduct.md";
  assert.deepEqual(quietCall(call(entry), versioned), shown);
});

test("a button on a UNC active entry recognizes calls from earlier versions", () => {
  const root = "\\\\server\\share\\Orchestra";
  const entry = root + "\\active\\conduct.md";
  const request = "Fix the login";
  const call = (sent: string) =>
    buildCall({
      orchestration: "dev-squad",
      revision: 1,
      name: "Dev Squad",
      thread: "th-1",
      request,
      ticket: "orchestra-20261220-1104-5091",
      entry: sent,
      runtimeMode: "full-access",
    });
  const shown = { name: "Dev Squad", request };
  assert.deepEqual(quietCall(call(entry), entry), shown);
  assert.deepEqual(quietCall(call(root + "\\versions\\3.5.2\\conduct.md"), entry), shown);
  assert.equal(quietCall(call("\\\\elsewhere\\share\\Orchestra\\active\\conduct.md"), entry), null);
  const versioned = root + "\\versions\\3.5.2\\conduct.md";
  assert.deepEqual(quietCall(call(entry), versioned), shown);
});

test("the interface build shows only its three steps", () => {
  assert.equal(
    buildStep("> git -c core.longpaths=true clone --depth 1 --branch v0.1.17 x y"),
    "Step 1 of 3 · Downloading T3 Code's source",
  );
  assert.equal(
    buildStep('> npx --yes pnpm@10.1.0 install --filter "@t3tools/web..." --frozen-lockfile'),
    "Step 2 of 3 · Installing its packages",
  );
  assert.equal(
    buildStep("> npx --yes pnpm@10.1.0 exec vp build"),
    "Step 3 of 3 · Building the interface with the Orchestra button",
  );
  assert.equal(buildStep("Progress: resolved 1200, reused 1180"), undefined);
});
