import { readFileSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { authoringSchema, parseTeam } from "../src/adapters/team-schema.ts";

function readAsset(root: string, ...parts: string[]) {
  const path = realpathSync(join(root, ...parts));
  const local = relative(root, path);
  if (local !== parts.join(sep)) throw Error("Expected a local file at " + parts.join("/"));
  const text = readFileSync(path, "utf8").replaceAll("\r\n", "\n").trim();
  if (!text) throw Error("Empty file " + local);
  return text;
}

function skillBody(root: string, role: string, name: string) {
  const file = readAsset(root, "agents", role, "skills", name, "SKILL.md");
  const [metadata, ...body] = file.split("\n---\n");
  if (!metadata.split("\n").includes("name: " + name) || !body.join("").trim())
    throw Error("Invalid skill for " + role + ": " + name);
  return body.join("\n---\n").trim();
}

export function compileTeam(folder: string) {
  const root = realpathSync(folder);
  const source = authoringSchema.parse(JSON.parse(readAsset(root, "workflow.json")));
  const agents = Object.entries(source.agents).map(([id, role]) => {
    const { skills, ...settings } = role;
    readAsset(root, "agents", id, "AGENT.md");
    const prompt = readAsset(root, "agents", id, "SYSTEM.md");
    const instructions = skills.map((name) => skillBody(root, id, name));
    const systemPrompt = [prompt, ...instructions].join("\n\n");
    return [id, { ...settings, systemPrompt }];
  });
  return parseTeam({ ...source, agents: Object.fromEntries(agents) });
}

export function portableJSON(folder: string) {
  return JSON.stringify(compileTeam(folder), null, 2) + "\n";
}
