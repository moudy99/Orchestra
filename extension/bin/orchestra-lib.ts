import { dirname, join } from "node:path";
import { runLibraryCommand } from "../../src/adapters/library/cli.ts";
import { nodeFileIo } from "../../src/adapters/library/node-io.ts";
import { saveAsked } from "../../src/adapters/library/proposals.ts";
import { decodeWorkflow } from "../../src/adapters/contracts/workflow.ts";
import type { WorkflowDocument } from "../../src/domain/revision.ts";
import { libraryEnv, orchestraHome } from "./env.ts";

function starterPath() {
  const path = process.env.ORCHESTRA_LIB_STARTER;
  if (!path) throw new Error("ORCHESTRA_LIB_STARTER must name the Full Team document");
  return path;
}

function builtIn(path: string, name: string): WorkflowDocument {
  const text = nodeFileIo.readText(path);
  if (text === undefined) throw new Error("The " + name + " document is missing at " + path);
  const decoded = decodeWorkflow(JSON.parse(text) as unknown);
  if (!decoded.ok)
    throw new Error("The " + name + " document is invalid: " + JSON.stringify(decoded.diagnostics));
  return decoded.document;
}

const env = {
  ...libraryEnv(orchestraHome(), () => builtIn(starterPath(), "Full Team")),
  squad: () => builtIn(join(dirname(starterPath()), "dev-squad.v2.json"), "Dev Squad"),
};

async function main() {
  const argv = process.argv.slice(2);
  const outcome =
    argv[0] === "save"
      ? await saveAsked(env, argv[1] ?? "", argv[2] ?? "")
      : await runLibraryCommand(argv, env);
  process.stdout.write(JSON.stringify(outcome.body, null, 2) + "\n");
  process.exitCode = outcome.code;
}

main().catch((error: unknown) => {
  process.stdout.write(
    JSON.stringify({ ok: false, reason: "failed", message: String(error) }) + "\n",
  );
  process.exitCode = 1;
});
