import { realpathSync } from "node:fs";
import { readAsset, skillBody } from "../src/adapters/migrate-team.ts";
import { authoringSchema, parseTeam } from "../src/adapters/team-schema.ts";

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
