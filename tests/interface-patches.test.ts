import assert from "node:assert/strict";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { guidance, hostVersion } from "../extension/interface/build.mjs";
import {
  applyPatches,
  composer,
  insertOnce,
  patches,
  sidebarRow,
  timelineLogic,
} from "../extension/interface/patches.mjs";

const inComposer = patches.filter((patch) => patch.file === composer);

const checkout = process.env.T3CODE_CHECKOUT ?? "/home/sandbox/t3code-0116";
const fixture = join("tests", "fixtures", "t3code-0.1.16", "ChatComposer.fixture.txt");

function staged() {
  const root = mkdtempSync(join(tmpdir(), "orchestra-patches-"));
  mkdirSync(join(root, dirname(composer)), { recursive: true });
  cpSync(fixture, join(root, composer));
  const others = new Map<string, string[]>();
  for (const patch of patches) {
    if (patch.file === composer) continue;
    others.set(patch.file, [...(others.get(patch.file) ?? []), patch.anchor]);
  }
  for (const [file, anchors] of others) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    writeFileSync(join(root, file), anchors.join("\n") + "\n", "utf8");
  }
  return root;
}

test("the fixture holds one of every composer anchor the table patches", () => {
  const text = readFileSync(fixture, "utf8");
  for (const patch of inComposer)
    assert.equal(text.split(patch.anchor).length - 1, 1, patch.id + " anchor count");
});

test("every patch is applied once and a second run changes nothing", () => {
  const root = staged();
  applyPatches(root);
  const first = readFileSync(join(root, composer), "utf8");
  for (const patch of inComposer) assert.ok(first.includes(patch.insert), patch.id + " is missing");
  assert.equal(first.split('from "../orchestra"').length - 1, 1);
  assert.match(first, /import \{[^}]*\bwithOrchestraCommands\b[^}]*\} from "\.\.\/orchestra";/);
  assert.ok(
    first.includes(
      "selectedProviderSlashCommands: withOrchestraCommands(selectedProviderSlashCommands),",
    ),
  );
  applyPatches(root);
  assert.equal(readFileSync(join(root, composer), "utf8"), first);
});

test("the patched fixture differs from the unpatched one only by the inserts", () => {
  const root = staged();
  const before = readFileSync(fixture, "utf8");
  applyPatches(root);
  const after = readFileSync(join(root, composer), "utf8");
  for (const patch of inComposer) {
    assert.ok(after.includes(patch.insert), patch.id);
    assert.equal(after.split(patch.insert).length - 1, 1, patch.id + " applied once");
  }
  const strip = (text: string) => {
    let out = text;
    for (const patch of inComposer)
      out = patch.replace
        ? out.split(patch.insert).join(patch.anchor)
        : out.split(patch.insert + "\n").join("");
    return out;
  };
  assert.equal(strip(after), strip(before));
});

test("the real v0.1.16 checkout takes every patch, twice, when a checkout is present", (t) => {
  const source = join(checkout, composer);
  if (!existsSync(source)) return t.skip("no T3 Code checkout to patch");
  const root = mkdtempSync(join(tmpdir(), "orchestra-patches-real-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of new Set(patches.map((patch) => patch.file))) {
    mkdirSync(join(root, dirname(file)), { recursive: true });
    cpSync(join(checkout, file), join(root, file));
  }
  applyPatches(root);
  applyPatches(root);
  for (const patch of patches)
    assert.ok(
      readFileSync(join(root, patch.file), "utf8").includes(patch.insert),
      patch.id + " is missing",
    );
});

test("a missing anchor stops and names its patch", () => {
  const patch = {
    id: "P9",
    file: "x.ts",
    anchor: "const gone = 1;",
    insert: "added",
    before: false,
  };
  assert.throws(
    () => insertOnce("nothing here", patch),
    /patch P9 expected one anchor in x\.ts and found 0/,
  );
});

test("the 0.1.17 anchors preserve display text and the inline limit for ordinary agents", () => {
  const cases = [
    ["P7", "{specialRow ? (", "<OrchestraCallDivider message={row.message} />"],
    [
      "P15",
      "    <ChatMarkdown\n      text={text}\n      cwd={props.markdownCwd}",
      "<OrchestraCallMessage text={text}>",
    ],
    [
      "P14",
      "batch.length <= INLINE_AGENT_LIMIT &&\n      batch.some((entry) => isLiveSubagentTurnItem(entry.projectedItem.item))",
      "isOrchestraAgentCard(item)",
    ],
  ];
  for (const [id, anchor, expected] of cases) {
    const patch = patches.find((p) => p.id === id);
    assert.ok(patch);
    const result = insertOnce(anchor, patch);
    assert.equal(result.split(expected).length, 2);
    assert.equal(insertOnce(result, patch), result);
    if (id === "P14") assert.match(result, /batch.length <= INLINE_AGENT_LIMIT &&/);
  }
});

test("an anchor that appears twice stops and names its patch", () => {
  const patch = { id: "P7", file: "y.ts", anchor: "a", insert: "b", before: false };
  assert.throws(() => insertOnce("a a", patch), /patch P7 .* found 2/);
});

test("a patch that is already applied is left alone", () => {
  const patch = { id: "P1", file: "z.ts", anchor: "anchor", insert: "line", before: false };
  const text = "anchor\nline";
  assert.equal(insertOnce(text, patch), text);
});

test("a previously patched composer leaves T3 question answers alone without adding another send hook", () => {
  const patch = patches.find((p) => p.id === "P3");
  assert.ok(patch);
  const before =
    patch.insert.replace('submissionTarget === "provider-turn" && ', "") + "\n" + patch.anchor;
  const after = insertOnce(before, patch);
  assert.match(after, /submissionTarget === "provider-turn" && orchestraSend/);
  assert.equal(after.split("orchestraSend(").length, 2);
  assert.equal(insertOnce(after, patch), after);
});

test("one insert goes in at two anchors, once each, and a second run changes nothing", () => {
  const first = {
    id: "P12",
    file: "row.tsx",
    anchor: "{a}\n{title}",
    insert: "<Mark />",
    before: true,
  };
  const second = {
    id: "P12b",
    file: "row.tsx",
    anchor: "{a}\n{line}",
    insert: "<Mark />",
    before: true,
  };
  const once = insertOnce(insertOnce("{a}\n{title}\n{a}\n{line}", first), second);
  assert.equal(once, "<Mark />\n{a}\n{title}\n<Mark />\n{a}\n{line}");
  assert.equal(insertOnce(insertOnce(once, first), second), once);
});

test("the sidebar row shows the Orchestra mark in both of its layouts, once each", (t) => {
  const root = staged();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  applyPatches(root);
  applyPatches(root);
  const row = readFileSync(join(root, sidebarRow), "utf8");
  assert.equal(row.split("<OrchestraThreadMark ").length - 1, 2);
  assert.equal(row.split("import { OrchestraThreadMark }").length - 1, 1);
});

test("the thread keeps every Orchestra agent's card out of the turn fold, once", (t) => {
  const root = staged();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  applyPatches(root);
  applyPatches(root);
  const logic = readFileSync(join(root, timelineLogic), "utf8");
  assert.equal(logic.split('from "../orchestra/logic"').length - 1, 1);
  assert.equal(logic.split("isOrchestraAgentCard(item)").length - 1, 1);
  assert.ok(!logic.includes("isLiveSubagentTurnItem(entry.projectedItem.item)"));
});

test("the patch table names every patch it applies", () => {
  for (const patch of patches) assert.match(patch.id, /^P\d+[a-z]?$/);
  assert.equal(new Set(patches.map((patch) => patch.id)).size, patches.length);
});

test("the marker records the patch ids", () => {
  const text = readFileSync(join("extension", "interface", "build.mjs"), "utf8");
  assert.match(text, /patches: patches\.map\(\(patch\) => patch\.id\)/);
});

test(
  "the build reads the T3 launcher without a shell on POSIX",
  { skip: process.platform === "win32" },
  (t) => {
    const base = mkdtempSync(join(tmpdir(), "orchestra-build-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const literal = join(base, "$(printf INJECTED)");
    const injected = join(base, "INJECTED");
    for (const [folder, version] of [
      [literal, "0.1.16"],
      [injected, "9.9.9"],
    ] as const) {
      mkdirSync(folder, { recursive: true });
      const stub = join(folder, "t3");
      writeFileSync(stub, '#!/bin/sh\necho "t3 v' + version + '"\n');
      chmodSync(stub, 0o755);
    }
    const previous = process.env.T3CODE_CLI_PATH;
    process.env.T3CODE_CLI_PATH = join(literal, "t3");
    try {
      assert.equal(hostVersion(), "0.1.16");
    } finally {
      if (previous === undefined) delete process.env.T3CODE_CLI_PATH;
      else process.env.T3CODE_CLI_PATH = previous;
    }
  },
);

test("the build's final menu hint names Alt only on Windows", () => {
  const mac = guidance("/tmp/button", "0.1.16", "darwin").join("\n");
  assert.doesNotMatch(mac, /Alt/);
  assert.match(mac, /View > Use Custom Frontend/);
  assert.match(mac, /menu bar/);
  const win = guidance("C:\\button", "0.1.16", "win32").join("\n");
  assert.match(win, /press Alt/);
});
