import assert from "node:assert/strict";
import test from "node:test";
import { buildFromSource, fallbackSource } from "../extension/interface/source.mjs";

test("try the installed T3 release first and fall back only when its build fails", () => {
  const attempts: string[] = [];
  function prepare(tag: string) {
    attempts.push(tag);
    if (tag === "10.2.1") throw new Error("missing composer anchor");
  }
  assert.equal(buildFromSource("8.1.0", false, prepare), "8.1.0");
  assert.deepEqual(attempts, ["8.1.0"]);
  assert.equal(buildFromSource("10.2.1", false, prepare), fallbackSource);
  assert.deepEqual(attempts, ["8.1.0", "10.2.1", fallbackSource]);
});

test("keep explicit checkouts exact and never retry the same failed source", () => {
  const attempts: string[] = [];
  const broken = (tag: string) => {
    attempts.push(tag);
    throw new Error("no tag");
  };
  assert.throws(() => buildFromSource("9.2.0", true, broken), /no tag/);
  assert.throws(() => buildFromSource(fallbackSource, false, broken), /no tag/);
  assert.throws(() => buildFromSource("9.3.1", false, broken), /no tag/);
  assert.deepEqual(attempts, ["9.2.0", fallbackSource, "9.3.1", fallbackSource]);
});
