import { homedir } from "node:os";
import { join } from "node:path";
import { sha256 } from "../../src/adapters/artifacts/store.ts";
import type { CliEnv } from "../../src/adapters/library/cli.ts";
import { newWorkflowId } from "../../src/adapters/library/ids.ts";
import { nodeFileIo } from "../../src/adapters/library/node-io.ts";
import type { WorkflowDocument } from "../../src/domain/revision.ts";

export function orchestraHome() {
  const local = process.env.LOCALAPPDATA;
  if (process.platform === "win32" && local) return join(local, "Orchestra");
  if (process.platform === "darwin")
    return join(homedir(), "Library", "Application Support", "Orchestra");
  return join(homedir(), ".orchestra");
}

function folders(interfaceRoot: string) {
  return nodeFileIo
    .list(interfaceRoot)
    .map((name) => join(interfaceRoot, name))
    .filter((folder) => nodeFileIo.lstat(folder)?.directory === true);
}

export function libraryEnv(home: string, starter: () => WorkflowDocument): CliEnv {
  return {
    root: join(home, "data", "orchestrations"),
    proposals: join(home, "data", "proposals"),
    interfaceFolders: folders(join(home, "interface")),
    io: nodeFileIo,
    hash: sha256,
    now: () => new Date(),
    newWorkflowId,
    starter,
  };
}
