import assert from "node:assert/strict";
import test from "node:test";
import {
  lastStage,
  logoPixels,
  renderLogo,
  renderWordmark,
  wordmarkRows,
} from "../scripts/setup-art.ts";

const key = (pixel: readonly number[] | null) => (pixel === null ? "" : pixel.join(","));

test("the terminal logo draws the three players, the baton and the star in their colours", () => {
  const colors = new Set(logoPixels(40).flat().map(key));
  for (const color of ["244,63,94", "245,158,11", "16,185,129", "124,58,237", "255,255,255"])
    assert.ok(colors.has(color), color);
  const staffRows = logoPixels(40, 0).filter((row) => row.some((pixel) => pixel !== null));
  assert.equal(staffRows.length, 5);
  assert.ok(
    logoPixels(40, 0)
      .flat()
      .every((pixel) => pixel === null || key(pixel) === "112,112,132"),
  );
});

test("each stage adds a part of the logo, and the last stage is the whole logo", () => {
  const count = (stage: number) =>
    logoPixels(40, stage)
      .flat()
      .filter((pixel) => pixel !== null).length;
  for (let stage = 1; stage <= lastStage; stage++) assert.ok(count(stage) > count(stage - 1));
  assert.deepEqual(logoPixels(40), logoPixels(40, lastStage));
});

test("the logo prints two pixel rows per line, in true colour, 256 colours or plain blocks", () => {
  const pixels = logoPixels(40);
  const plain = renderLogo(pixels, "none");
  assert.equal(plain.length, 20);
  assert.ok(plain.every((line) => line.length === 40 && !line.includes("\x1b")));
  assert.ok(renderLogo(pixels, "truecolor").join("").includes("\x1b[38;2;244;63;94m"));
  assert.ok(renderLogo(pixels, "256").join("").includes("\x1b[38;5;"));
  assert.ok(!plain.join("").includes("▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀"), "no staff without colour");
});

test("the wordmark spells ORCHESTRA in six rows of equal width and reveals from the left", () => {
  const rows = wordmarkRows();
  assert.equal(rows.length, 6);
  assert.ok(rows.every((row) => row.length === rows[0]?.length));
  assert.ok((rows[0]?.length ?? 0) <= 78);
  assert.deepEqual(renderWordmark("none"), rows);
  const half = renderWordmark("none", 20);
  assert.ok(half.every((row) => row.slice(20).trim() === ""));
});
