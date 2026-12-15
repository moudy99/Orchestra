import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { applyPatches, composer, insertOnce, patches } from "../extension/interface/patches.mjs";

const checkout = process.env.T3CODE_CHECKOUT ?? "/home/sandbox/t3code-0116";

test("every patch is applied once and a second run changes nothing", (t) => {
  const source = join(checkout, composer);
  if (!existsSync(source)) return t.skip("no T3 Code checkout to patch");
  const root = mkdtempSync(join(tmpdir(), "orchestra-patches-"));
  cpSync(join(checkout, "apps"), join(root, "apps"), { recursive: true });
  applyPatches(root);
  const first = readFileSync(join(root, composer), "utf8");
  for (const patch of patches) assert.ok(first.includes(patch.insert), patch.id + " is missing");
  applyPatches(root);
  assert.equal(readFileSync(join(root, composer), "utf8"), first);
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

test("an anchor that appears twice stops and names its patch", () => {
  const patch = { id: "P7", file: "y.ts", anchor: "a", insert: "b", before: false };
  assert.throws(() => insertOnce("a a", patch), /patch P7 .* found 2/);
});

test("a patch that is already applied is left alone", () => {
  const patch = { id: "P1", file: "z.ts", anchor: "anchor", insert: "line", before: false };
  const text = "line\nanchor";
  assert.equal(insertOnce(text, patch), text);
});

test("the patch table names every patch it applies", () => {
  for (const patch of patches) assert.match(patch.id, /^P\d+$/);
  assert.equal(new Set(patches.map((patch) => patch.id)).size, patches.length);
});

test("the marker records the patch ids", () => {
  const text = readFileSync(join("extension", "interface", "build.mjs"), "utf8");
  assert.match(text, /patches: patches\.map\(\(patch\) => patch\.id\)/);
});
