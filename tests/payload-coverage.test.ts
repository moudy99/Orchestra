import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import test from "node:test";
import { sources } from "../scripts/payload-sources.ts";

const built = "dist/src";
const imports = /(?:from|import)\s+"([^"]+)"/g;

function reachable(start: string, found = new Set<string>()) {
  if (found.has(start) || !existsSync(start)) return found;
  found.add(start);
  const text = readFileSync(start, "utf8");
  for (const [, specifier] of text.matchAll(imports)) {
    if (!specifier.startsWith(".")) continue;
    reachable(join(dirname(start), specifier), found);
  }
  return found;
}

test("the payload carries every module the orchestra workflow loads at run time", (t) => {
  if (!existsSync(built)) return t.skip("run npm run build first");
  const needed = reachable(join(built, "adapters", "t3", "orchestra.js"));
  const shipped = new Set(Object.values(sources));
  const missing = [...needed]
    .filter((path) => !shipped.has(path))
    .map((path) => relative(built, path))
    .sort();
  assert.deepEqual(missing, []);
});

test("the payload carries every module the Full Team workflow loads at run time", (t) => {
  if (!existsSync(built)) return t.skip("run npm run build first");
  const needed = reachable(join(built, "adapters", "t3", "full-team.js"));
  const shipped = new Set(Object.values(sources));
  const missing = [...needed]
    .filter((path) => !shipped.has(path))
    .map((path) => relative(built, path))
    .sort();
  assert.deepEqual(missing, []);
});
