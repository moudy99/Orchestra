import { resolve } from "node:path";

export const version = "2.0.1-dev.2";
export const packageName = "@moudy99/orchestra";
export const supportedHosts = ["0.1.16"];
export const out = resolve(".run", "npm");
const kinds = [
  "change",
  "common",
  "design",
  "human",
  "inspect",
  "mode",
  "requirements",
  "score",
  "summarize",
  "task",
  "tests",
  "validate",
].map((name) => "adapters/t3/kinds/" + name + ".js");
const engine = [
  "adapters/t3/orchestra.js",
  "adapters/t3/reports.js",
  ...kinds,
  "adapters/library/io.js",
  "adapters/library/node-io.js",
  "adapters/artifacts/store.js",
  "adapters/git/head.js",
  "domain/canonical.js",
  "domain/decisions.js",
  "domain/graph.js",
  "domain/graph-run.js",
  "domain/graph-safety.js",
  "domain/revision.js",
];
const engineSources = Object.fromEntries(
  engine.map((path) => ["lib/" + path, "dist/src/" + path] as const),
);
export const sources: Readonly<Record<string, string>> = {
  ...engineSources,
  "lib/adapters/t3/full-team.js": "dist/src/adapters/t3/full-team.js",
  "lib/adapters/t3/briefs.js": "dist/src/adapters/t3/briefs.js",
  "lib/adapters/t3/stages.js": "dist/src/adapters/t3/stages.js",
  "lib/adapters/t3/requests.js": "dist/src/adapters/t3/requests.js",
  "lib/domain/team.js": "dist/src/domain/team.js",
  "lib/full-team.json": "templates/full-team.json",
  "lib/full-team.v2.json": "templates/full-team.v2.json",
  "bin/orchestra-lib.cjs": "dist/bin/orchestra-lib.cjs",
  "bin/orchestra-save.mjs": "dist/bin/orchestra-save.mjs",
  "orchestra-lib.cmd": "extension/orchestra-lib.cmd",
  "entry.md": "extension/entry.md",
  "call.md": "extension/call.md",
  "designer.md": "extension/designer.md",
  "start.cmd": "extension/start.cmd",
  "start-orchestra.cmd": "extension/start-orchestra.cmd",
  "start-save.cmd": "extension/start-save.cmd",
  "interface/build.mjs": "extension/interface/build.mjs",
  "interface/orchestra/AgentApproval.tsx": "extension/interface/orchestra/AgentApproval.tsx",
  "interface/orchestra/AgentLineup.tsx": "extension/interface/orchestra/AgentLineup.tsx",
  "interface/orchestra/AgentModelPicker.tsx": "extension/interface/orchestra/AgentModelPicker.tsx",
  "interface/orchestra/ModelBadge.tsx": "extension/interface/orchestra/ModelBadge.tsx",
  "interface/orchestra/OrchestraDefinitions.tsx":
    "extension/interface/orchestra/OrchestraDefinitions.tsx",
  "interface/orchestra/OrchestraFlow.tsx": "extension/interface/orchestra/OrchestraFlow.tsx",
  "interface/orchestra/OrchestraRuns.tsx": "extension/interface/orchestra/OrchestraRuns.tsx",
  "interface/orchestra/OrchestraWindow.tsx": "extension/interface/orchestra/OrchestraWindow.tsx",
  "interface/orchestra/OrchestraCallDivider.tsx":
    "extension/interface/orchestra/OrchestraCallDivider.tsx",
  "interface/orchestra/OrchestraRunNotices.tsx":
    "extension/interface/orchestra/OrchestraRunNotices.tsx",
  "interface/orchestra/OrchestraSwitch.tsx": "extension/interface/orchestra/OrchestraSwitch.tsx",
  "interface/orchestra/designer.ts": "extension/interface/orchestra/designer.ts",
  "interface/orchestra/entry.ts": "extension/interface/orchestra/entry.ts",
  "interface/orchestra/index.ts": "extension/interface/orchestra/index.ts",
  "interface/orchestra/logic.ts": "extension/interface/orchestra/logic.ts",
  "interface/orchestra/state.ts": "extension/interface/orchestra/state.ts",
  "interface/orchestra/useOrchestraSend.ts": "extension/interface/orchestra/useOrchestraSend.ts",
  "interface/orchestra/useThreadRun.ts": "extension/interface/orchestra/useThreadRun.ts",
  "interface/patches.mjs": "extension/interface/patches.mjs",
};
