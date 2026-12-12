import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import assert from "node:assert/strict";
const read = (file) => readFileSync(file, "utf8");
const pages = (dir) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((p) => p.endsWith(".md"))
    .map((p) => p.replaceAll("\\", "/"));
const index = read("docs/README.md");
for (const page of pages("docs")) {
  if (page !== "README.md")
    assert.ok(index.includes("(" + page + ")"), "Missing index entry " + page);
}
for (const name of readdirSync("specs", { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)) {
  assert.match(name, /^\d{3}-[a-z0-9-]+$/);
  assert.ok(read("specs/README.md").includes("(" + name + "/spec.md)"), "Missing spec " + name);
  for (const file of ["spec", "plan", "tasks", "progress"])
    assert.ok(read("specs/" + name + "/" + file + ".md").trim());
}
const files = ["README.md", "CONTRIBUTING.md", "AGENTS.md", "CLAUDE.md"];
for (const dir of ["docs", "specs", "templates"])
  for (const page of pages(dir)) files.push(dir + "/" + page);
for (const file of files) {
  for (const [, url] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|#|mailto:)/.test(url)) continue;
    assert.ok(
      existsSync(resolve(dirname(file), url.split("#")[0])),
      file + " has broken link " + url,
    );
  }
}
console.log("Checked local links and indexes for " + files.length + " pages");
