import assert from "node:assert/strict";
import test from "node:test";
import { parseDesignerCommand } from "../extension/interface/orchestra/designer.ts";
import {
  addExample,
  addedAgents,
  editExample,
  editedAgents,
  exampleModels,
  exampleRoute,
} from "../extension/interface/orchestra/howto.ts";

const permissionWords: Readonly<Record<string, string>> = {
  "reads only": "read-only",
  "writes and commits code": "edit-and-commit",
};

function numbered(text: string) {
  return text.split("\n").filter((line) => /^\d\. /.test(line));
}

test("both examples are designer commands with four numbered lines", () => {
  assert.equal(parseDesignerCommand(addExample)?.action, "add");
  assert.equal(parseDesignerCommand(editExample)?.action, "edit");
  assert.deepEqual(
    numbered(addExample).map((line) => line[0]),
    ["1", "2", "3", "4"],
  );
  assert.deepEqual(
    numbered(editExample).map((line) => line[0]),
    ["1", "2", "3", "4"],
  );
});

test("the shown result has each agent of the prompt with its role and permission", () => {
  const lines = numbered(addExample);
  assert.equal(addedAgents.length, lines.length);
  lines.forEach((line, index) => {
    const [person, role, model, may] = line.slice(3).split(" · ");
    const agent = addedAgents[index];
    assert.equal(agent?.name, person + " (" + role + ")");
    assert.deepEqual(agent?.model, exampleModels[model ?? ""]);
    assert.equal(agent?.permission, permissionWords[(may ?? "").split(".")[0] ?? ""]);
  });
});

test("the edited result shows exactly what the edit example changes", () => {
  const changed = editedAgents.filter(
    (agent, index) => JSON.stringify(agent) !== JSON.stringify(addedAgents[index]),
  );
  assert.deepEqual(
    changed.map((agent) => agent.name),
    ["Leo (Implementer)", "Sara (Security Reviewer)", "Nora (Reporter)"],
  );
  assert.deepEqual(editedAgents[3]?.skills, ["reporter/skills/release-notes-checklist"]);
  assert.match(editExample, /Nora: add a skill/);
  assert.match(editExample, /above 7, at most 2 times/);
  assert.equal(editedAgents[1]?.model?.model, "claude-sonnet-5-5");
  assert.match(editExample, /Leo: use Sonnet 5\.5/);
  assert.match(editExample, /Sara: her role becomes Security Reviewer/);
});

test("every step of the example route names an agent of the result", () => {
  const roles = new Set(addedAgents.map((agent) => agent.role));
  for (const stop of exampleRoute) for (const role of stop.agents) assert.ok(roles.has(role), role);
  assert.deepEqual(
    exampleRoute.map((stop) => stop.kind),
    ["requirements", "human", "change", "inspect", "score-review", "summarize"],
  );
});
