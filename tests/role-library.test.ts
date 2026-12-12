import assert from "node:assert/strict";
import test from "node:test";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  unlinkSync,
  symlinkSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { compileTeam, portableJSON } from "../scripts/compile-team.ts";
import manifest from "../templates/full-team/workflow.json" with { type: "json" };

const folder = "templates/full-team";
function fixture(t: import("node:test").TestContext) {
  const temp = mkdtempSync(join(tmpdir(), "orchestra-team-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const copy = join(temp, "team");
  cpSync(folder, copy, { recursive: true });
  return copy;
}
test("all nine roles have separate definitions, prompts and two initial skills", () => {
  const team = compileTeam(folder);
  assert.equal(Object.keys(team.agents).length, 9);
  for (const [id, role] of Object.entries(manifest.agents)) {
    const dir = join(folder, "agents", id);
    assert.ok(readFileSync(join(dir, "AGENT.md"), "utf8").includes(role.name));
    assert.equal(role.skills.length, 2);
    assert.ok(
      team.agents[id].systemPrompt.startsWith(readFileSync(join(dir, "SYSTEM.md"), "utf8").trim()),
    );
  }
  assert.equal(new Set(Object.values(team.agents).map((a) => a.systemPrompt)).size, 9);
  assert.equal(portableJSON(folder), readFileSync("templates/full-team.json", "utf8"));
});
test("role edits are isolated and unassigned skill text is excluded", (t) => {
  const copy = fixture(t);
  const draft = structuredClone(manifest);
  draft.agents.planner.skills = ["impact-map"];
  writeFileSync(join(copy, "workflow.json"), JSON.stringify(draft));
  writeFileSync(join(copy, "agents/planner/SYSTEM.md"), "Custom planner");
  const original = compileTeam(folder);
  const compiled = compileTeam(copy);
  const prompt = compiled.agents.planner.systemPrompt;
  assert.match(prompt, /^Custom planner/);
  assert.match(prompt, /Trace the smallest change/);
  assert.doesNotMatch(prompt, /Plan a targeted repair/);
  assert.deepEqual(compiled.agents.staff, original.agents.staff);
  assert.notEqual(portableJSON(copy), portableJSON(folder));
});
test("duplicates and paths are rejected before reading skill files", (t) => {
  const copy = fixture(t);
  for (const skills of [["impact-map", "impact-map"], ["../staff"], ["C:/outside"]]) {
    const draft = structuredClone(manifest);
    draft.agents.planner.skills = skills;
    writeFileSync(join(copy, "workflow.json"), JSON.stringify(draft));
    assert.throws(() => compileTeam(copy), /skills/);
  }
});
test("empty and missing role files block compilation", (t) => {
  const copy = fixture(t);
  const file = join(copy, "agents/planner/SYSTEM.md");
  writeFileSync(file, "  ");
  assert.throws(() => compileTeam(copy), /Empty file/);
  unlinkSync(file);
  assert.throws(() => compileTeam(copy), /ENOENT/);
});
test("reject a mismatched skill name", (t) => {
  const copy = fixture(t);
  writeFileSync(
    join(copy, "agents/planner/skills/impact-map/SKILL.md"),
    "---\nname: another\n---\nDetails",
  );
  assert.throws(() => compileTeam(copy), /Invalid skill/);
});
test("cannot follow a redirected agent directory outside the library", (t) => {
  const copy = fixture(t);
  const agent = join(copy, "agents/planner");
  const outside = join(copy, "..", "outside");
  renameSync(agent, outside);
  symlinkSync(outside, agent, "junction");
  assert.throws(() => compileTeam(copy), /Expected a local file/);
});
