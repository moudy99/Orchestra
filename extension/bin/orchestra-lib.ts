import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { runLibraryCommand, type CliEnv } from "../../src/adapters/library/cli.ts";
import { nodeFileIo } from "../../src/adapters/library/node-io.ts";
import { decodeWorkflow } from "../../src/adapters/contracts/workflow.ts";
import type { WorkflowDocument } from "../../src/domain/revision.ts";
import { libraryEnv, orchestraHome } from "./env.ts";

function starter(): WorkflowDocument {
  const path = process.env.ORCHESTRA_LIB_STARTER;
  if (!path) throw new Error("ORCHESTRA_LIB_STARTER must name the Full Team document");
  const text = nodeFileIo.readText(path);
  if (text === undefined) throw new Error("The Full Team document is missing at " + path);
  const decoded = decodeWorkflow(JSON.parse(text) as unknown);
  if (!decoded.ok)
    throw new Error("The Full Team document is invalid: " + JSON.stringify(decoded.diagnostics));
  return decoded.document;
}

const startSave: CliEnv["startSave"] = async ({ attempt, path }) => {
  const helper = join(dirname(process.argv[1] ?? ""), "..", "start-save.cmd");
  const proposal = /([0-9a-f]{64})\.json$/.exec(path)?.[1] ?? "";
  const line = '"' + helper + '" ' + attempt + " " + proposal;
  const result = spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", '"' + line + '"'], {
    windowsVerbatimArguments: true,
    windowsHide: true,
    encoding: "utf8",
  });
  if (result.status !== 0)
    throw new Error("The save could not start: " + (result.stderr || result.stdout).trim());
};

const env = libraryEnv(orchestraHome(), starter, startSave);

async function main() {
  const outcome = await runLibraryCommand(process.argv.slice(2), env);
  process.stdout.write(JSON.stringify(outcome.body, null, 2) + "\n");
  process.exitCode = outcome.code;
}

main().catch((error: unknown) => {
  process.stdout.write(
    JSON.stringify({ ok: false, reason: "failed", message: String(error) }) + "\n",
  );
  process.exitCode = 1;
});
