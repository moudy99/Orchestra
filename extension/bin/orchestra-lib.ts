import { homedir } from "node:os";
import { join } from "node:path";
import { runLibraryCommand, type CliEnv } from "../../src/adapters/library/cli.ts";
import { nodeFileIo } from "../../src/adapters/library/node-io.ts";
import { sha256 } from "../../src/adapters/artifacts/store.ts";
import { decodeWorkflow } from "../../src/adapters/contracts/workflow.ts";
import type { WorkflowDocument } from "../../src/domain/revision.ts";

function orchestraHome() {
  const local = process.env.LOCALAPPDATA;
  return local ? join(local, "Orchestra") : join(homedir(), ".orchestra");
}

function folders(interfaceRoot: string) {
  return nodeFileIo
    .list(interfaceRoot)
    .map((name) => join(interfaceRoot, name))
    .filter((folder) => nodeFileIo.lstat(folder)?.directory === true);
}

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

const home = orchestraHome();
const env: CliEnv = {
  root: join(home, "data", "orchestrations"),
  proposals: join(home, "data", "proposals"),
  interfaceFolders: folders(join(home, "interface")),
  io: nodeFileIo,
  hash: sha256,
  now: () => new Date(),
  newWorkflowId: () => "orch-" + sha256(String(Date.now()) + Math.random()).slice(7, 19),
  starter,
};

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
