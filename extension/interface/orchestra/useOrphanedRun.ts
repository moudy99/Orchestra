import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { threadRuntimeIsActive } from "@t3tools/client-runtime/state/shell";
import { ThreadId, type EnvironmentId } from "@t3tools/contracts";
import { useEffect } from "react";
import { useQuietThreadShell } from "~/state/entities";
import { readPrimaryEnvironmentId } from "~/state/environments";
import { environmentPresentations } from "~/state/presentation";
import { orchestraEntry } from "./entry";
import { stopPlan } from "./logic";
import { orphanedTicket, parseRunView, type RunEntry } from "./runs";
import { useTerminalCommand } from "./useOrchestraDelete";

const graceMs = 20_000;

async function ended(ticket: string) {
  try {
    const path = "/orchestra/runs/" + encodeURIComponent(ticket) + ".json";
    const response = await fetch(path, { cache: "no-store" });
    const view = response.ok ? parseRunView(await response.json()) : null;
    return view !== null && view.state !== "running" && view.state !== "waiting";
  } catch {
    return false;
  }
}

export function useStopOrphanedRun(
  environmentId: EnvironmentId,
  threadId: string | null,
  run: RunEntry | null,
) {
  const ref = threadId === null ? null : scopeThreadRef(environmentId, ThreadId.make(threadId));
  const shell = useQuietThreadShell(ref);
  const connected = useAtomValue(
    environmentPresentations.presentationAtom(environmentId),
    (environment) => environment?.connection.phase === "connected",
  );
  const command = useTerminalCommand();
  const known = shell !== null && connected && readPrimaryEnvironmentId() === environmentId;
  const busy = !known
    ? null
    : threadRuntimeIsActive(shell.runtime) ||
      (shell.runningSubagentCount ?? 0) > 0 ||
      (shell.pendingBackgroundTasks?.length ?? 0) > 0;
  const ticket = orphanedTicket(run, busy);
  const checkpoint = run?.checkpoint ?? 0;
  useEffect(() => {
    if (ticket === null) return;
    const timer = window.setTimeout(() => {
      void command(stopPlan(orchestraEntry, ticket, checkpoint), () => ended(ticket));
    }, graceMs);
    return () => window.clearTimeout(timer);
  }, [ticket, checkpoint]);
}
