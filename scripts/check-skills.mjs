import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const sync = process.argv.includes("--sync");
const list = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
const codex = ".agents/skills";
const claude = ".claude/skills";
const names = list(codex);
assert.ok(names.includes("orchestra-workflow"));
for (const name of names.filter((n) => n.startsWith("orchestra-"))) {
  const text = readFileSync(codex + "/" + name + "/SKILL.md", "utf8");
  const target = claude + "/" + name;
  assert.ok(text.startsWith("---\nname: " + name + "\ndescription: "));
  if (sync) {
    mkdirSync(target, { recursive: true });
    writeFileSync(target + "/SKILL.md", text);
  }
  assert.equal(readFileSync(target + "/SKILL.md", "utf8"), text, "Skill drift in " + name);
}
assert.deepEqual(names, list(claude), "Codex and Claude skill inventories differ");
console.log(names.length + " skills available to both agents");
