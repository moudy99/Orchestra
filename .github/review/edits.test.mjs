import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewBody } from "./policy.mjs";
import { blockingIds, applyEdits, editable, repairLimitReached } from "./edits.mjs";

test("only blocking IDs from the published review require edits", () => {
  const findings = ["critical", "high", "medium", "low", "suggestion"].map((severity) => ({
    severity,
    location: "src/file.ts:2",
    problem: "bad state",
    fix: "check value",
  }));
  assert.deepEqual(blockingIds(reviewBody("abc", findings, false, "base")), [
    "REV-001",
    "REV-002",
    "REV-003",
  ]);
});

test("only apply unique literal replacements in allowed files for all required IDs", () => {
  const path = "src/file.ts";
  const source = new Map([[path, "before before target"]]);
  const edit = { id: "REV-001", path, before: "target", after: "$&" };
  const apply = (patch, ids = ["REV-001"]) => applyEdits(source, ids, [{ ...edit, ...patch }]);
  assert.equal(apply({}).get(path), "before before $&");
  for (const change of [
    { before: "before" },
    { before: "missing" },
    { after: "target" },
    { id: "REV-002" },
    { path: "src/other.ts" },
  ])
    assert.throws(() => apply(change));
  assert.throws(() => apply({}, ["REV-001", "REV-002"]));
  for (const name of [
    ".github/workflows/check.yml",
    "src/../other.ts",
    "docs/.hidden.md",
    "package.json",
  ])
    assert.equal(editable(name), false);
});

test("three consecutive repair commits stop the loop", () => {
  const fix = { commit: { message: "Fix Orchestra review findings REV-001" } };
  assert.equal(repairLimitReached([fix, fix, fix]), true);
  assert.equal(repairLimitReached([fix, fix]), false);
  assert.equal(repairLimitReached([fix, { commit: { message: "Human update" } }, fix]), false);
});
