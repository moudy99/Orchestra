import { AuthTerminalOperateScope, ThreadId } from "@t3tools/contracts";
import { randomUUID } from "~/lib/utils";
import { readPrimaryEnvironmentId } from "~/state/environments";
import { readEnvironmentScope } from "~/state/session";
import { terminalEnvironment } from "~/state/terminal";
import { useAtomCommand } from "~/state/use-atom-command";
import { orchestraEntry } from "./entry";
import {
  archivePlan,
  gone,
  runCommand,
  snapshotSchema,
  type ArchivePlan,
  type CommandOutcome,
} from "./logic";
import { libraryChanged } from "./state";

const threadId = ThreadId.make("orchestra-library");
const pauseMs = 500;

async function archived(id: string) {
  try {
    const response = await fetch("/orchestra/library.json", { cache: "no-store" });
    return response.ok && gone(snapshotSchema(await response.json()), id);
  } catch {
    return false;
  }
}

export function useTerminalCommand() {
  const open = useAtomCommand(terminalEnvironment.open, { reportFailure: false });
  const write = useAtomCommand(terminalEnvironment.write, { reportFailure: false });
  const close = useAtomCommand(terminalEnvironment.close, { reportFailure: false });
  return async (
    plan: ArchivePlan | null,
    done: () => Promise<boolean>,
  ): Promise<CommandOutcome> => {
    const environmentId = readPrimaryEnvironmentId();
    if (!plan || !environmentId) return "unavailable";
    if (!readEnvironmentScope(environmentId, AuthTerminalOperateScope)) return "unavailable";
    const terminal = { threadId, terminalId: "orchestra-command-" + randomUUID() };
    const sent = (result: Readonly<{ _tag: string }>) => result._tag === "Success";
    return runCommand({
      open: async () =>
        sent(await open({ environmentId, input: { ...terminal, cwd: plan.cwd, env: plan.env } })),
      write: async () =>
        sent(await write({ environmentId, input: { ...terminal, data: plan.command + "\r" } })),
      close: () => close({ environmentId, input: { ...terminal, deleteHistory: true } }),
      done,
      pause: () => new Promise((resolve) => window.setTimeout(resolve, pauseMs)),
    });
  };
}

export function useOrchestraDelete() {
  const run = useTerminalCommand();
  return async (id: string): Promise<CommandOutcome> => {
    const outcome = await run(archivePlan(orchestraEntry, id), () => archived(id));
    libraryChanged();
    return outcome;
  };
}
