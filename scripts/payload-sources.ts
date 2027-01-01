import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

export const version = "3.6.0";
export const packageName = "@moudy99/orchestra";
export const out = resolve(".run", "npm");
const fullTeam = [
  "adapters/t3/full-team.js",
  "adapters/t3/briefs.js",
  "adapters/t3/stages.js",
  "adapters/t3/requests.js",
  "adapters/library/io.js",
  "adapters/library/node-io.js",
  "adapters/git/head.js",
  "domain/decisions.js",
  "domain/team.js",
];
const overlayFolder = "extension/interface/overlays";
const overlays = existsSync(overlayFolder)
  ? readdirSync(overlayFolder).filter((name) => name.endsWith(".json"))
  : [];
const overlaySources = Object.fromEntries(
  overlays.map((name) => ["interface/overlays/" + name, overlayFolder + "/" + name] as const),
);
const fullTeamSources = Object.fromEntries(
  fullTeam.map((path) => ["lib/" + path, "dist/src/" + path] as const),
);
export const sources: Readonly<Record<string, string>> = {
  ...fullTeamSources,
  ...overlaySources,
  "lib/full-team.json": "templates/full-team.json",
  "lib/full-team.v2.json": "templates/full-team.v2.json",
  "lib/dev-squad.v2.json": "templates/dev-squad.v2.json",
  "bin/orchestra-lib.cjs": "dist/bin/orchestra-lib.cjs",
  "bin/orchestra-run.cjs": "dist/bin/orchestra-run.cjs",
  "orchestra-lib": "extension/orchestra-lib",
  "orchestra-lib.cmd": "extension/orchestra-lib.cmd",
  "orchestra-run": "extension/orchestra-run",
  "orchestra-run.cmd": "extension/orchestra-run.cmd",
  "entry.md": "extension/entry.md",
  "conduct.md": "extension/conduct.md",
  "designer.md": "extension/designer.md",
  start: "extension/start",
  "start.cmd": "extension/start.cmd",
  "interface/build.mjs": "extension/interface/build.mjs",
  "interface/source.mjs": "extension/interface/source.mjs",
  "interface/fingerprint.mjs": "extension/interface/fingerprint.mjs",
  "interface/orchestra/AgentLineup.tsx": "extension/interface/orchestra/AgentLineup.tsx",
  "interface/orchestra/AgentModelPicker.tsx": "extension/interface/orchestra/AgentModelPicker.tsx",
  "interface/orchestra/ModelBadge.tsx": "extension/interface/orchestra/ModelBadge.tsx",
  "interface/orchestra/OrchestraDefinitions.tsx":
    "extension/interface/orchestra/OrchestraDefinitions.tsx",
  "interface/orchestra/OrchestraFlow.tsx": "extension/interface/orchestra/OrchestraFlow.tsx",
  "interface/orchestra/OrchestraHowTo.tsx": "extension/interface/orchestra/OrchestraHowTo.tsx",
  "interface/orchestra/OrchestraRuns.tsx": "extension/interface/orchestra/OrchestraRuns.tsx",
  "interface/orchestra/OrchestraTabs.tsx": "extension/interface/orchestra/OrchestraTabs.tsx",
  "interface/orchestra/OrchestraLogo.tsx": "extension/interface/orchestra/OrchestraLogo.tsx",
  "interface/orchestra/OrchestraThreadMark.tsx":
    "extension/interface/orchestra/OrchestraThreadMark.tsx",
  "interface/orchestra/OrchestraWindow.tsx": "extension/interface/orchestra/OrchestraWindow.tsx",
  "interface/orchestra/OrchestraAgentDivider.tsx":
    "extension/interface/orchestra/OrchestraAgentDivider.tsx",
  "interface/orchestra/OrchestraCallDivider.tsx":
    "extension/interface/orchestra/OrchestraCallDivider.tsx",
  "interface/orchestra/OrchestraCallMessage.tsx":
    "extension/interface/orchestra/OrchestraCallMessage.tsx",
  "interface/orchestra/OrchestraMenuRun.tsx": "extension/interface/orchestra/OrchestraMenuRun.tsx",
  "interface/orchestra/OrchestraRunDetails.tsx":
    "extension/interface/orchestra/OrchestraRunDetails.tsx",
  "interface/orchestra/OrchestraSwitch.tsx": "extension/interface/orchestra/OrchestraSwitch.tsx",
  "interface/orchestra/designer.ts": "extension/interface/orchestra/designer.ts",
  "interface/orchestra/entry.ts": "extension/interface/orchestra/entry.ts",
  "interface/orchestra/howto.ts": "extension/interface/orchestra/howto.ts",
  "interface/orchestra/index.ts": "extension/interface/orchestra/index.ts",
  "interface/orchestra/logic.ts": "extension/interface/orchestra/logic.ts",
  "interface/orchestra/runs.ts": "extension/interface/orchestra/runs.ts",
  "interface/orchestra/state.ts": "extension/interface/orchestra/state.ts",
  "interface/orchestra/useOrphanedRun.ts": "extension/interface/orchestra/useOrphanedRun.ts",
  "interface/orchestra/SingingLogo.tsx": "extension/interface/orchestra/SingingLogo.tsx",
  "interface/orchestra/useOrchestraDelete.ts":
    "extension/interface/orchestra/useOrchestraDelete.ts",
  "interface/orchestra/useOrchestraSend.ts": "extension/interface/orchestra/useOrchestraSend.ts",
  "interface/patches.mjs": "extension/interface/patches.mjs",
};
