import { AuthTerminalOperateScope, ThreadId, type EnvironmentId } from "@t3tools/contracts";
import { randomUUID } from "~/lib/utils";
import { readEnvironmentScope } from "~/state/session";
import { terminalEnvironment } from "~/state/terminal";
import { useAtomCommand } from "~/state/use-atom-command";
import { orchestraEntry } from "./entry";
import { archivePlan, gone, snapshotSchema } from "./logic";
import { libraryChanged } from "./state";

export type DeleteOutcome = "deleted" | "unavailable" | "failed";

const threadId = ThreadId.make("orchestra-library");
const checks = 30;
const pauseMs = 500;

async function archived(id: string) {
  try {
    const response = await fetch("/orchestra/library.json", { cache: "no-store" });
    return response.ok && gone(snapshotSchema(await response.json()), id);
  } catch {
    return false;
  }
}

async function waitUntilArchived(id: string) {
  for (let attempt = 0; attempt < checks; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, pauseMs));
    if (await archived(id)) return true;
  }
  return false;
}

export function useOrchestraDelete(environmentId: EnvironmentId) {
  const open = useAtomCommand(terminalEnvironment.open, { reportFailure: false });
  const write = useAtomCommand(terminalEnvironment.write, { reportFailure: false });
  const close = useAtomCommand(terminalEnvironment.close, { reportFailure: false });
  return async (id: string): Promise<DeleteOutcome> => {
    const plan = archivePlan(orchestraEntry, id);
    if (!plan || !readEnvironmentScope(environmentId, AuthTerminalOperateScope))
      return "unavailable";
    const terminal = { threadId, terminalId: "orchestra-delete-" + randomUUID() };
    const opened = await open({
      environmentId,
      input: { ...terminal, cwd: plan.cwd, env: plan.env },
    });
    if (opened._tag !== "Success") return "unavailable";
    const wrote = await write({ environmentId, input: { ...terminal, data: plan.command + "\r" } });
    const done = wrote._tag === "Success" && (await waitUntilArchived(id));
    await close({ environmentId, input: { ...terminal, deleteHistory: true } });
    if (done) libraryChanged();
    return done ? "deleted" : "failed";
  };
}
