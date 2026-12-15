import type { EnvironmentId } from "@t3tools/contracts";
import { toastManager } from "~/components/ui/toast";
import { orchestraEntry } from "./entry";
import { orchestraBeforeSend, type SendContext } from "./logic";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useThreadOrchestration,
} from "./state";

type SendInput = Pick<
  SendContext,
  "promptRef" | "applyPromptReplacementStable" | "routeKind" | "activeThread"
>;

function secureRandom() {
  return (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;
}

export function useOrchestraSend(context: {
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
  gitCwd: string | null;
}) {
  const [enabled] = useOrchestraEnabled();
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(
    context.environmentId,
    context.activeThreadId ?? context.draftId,
  );
  const library = useLibrary(null);
  return (input: SendInput) => {
    const outcome = orchestraBeforeSend({
      ...input,
      enabled,
      environmentId: context.environmentId,
      activeThreadId: context.activeThreadId,
      draftId: context.draftId,
      gitCwd: context.gitCwd,
      snapshot: library.snapshot,
      defaultId: fallback,
      threadEntry: thread,
      entry: orchestraEntry,
      now: new Date(),
      random: secureRandom,
      store: setThread,
    });
    if (outcome === "cancel")
      toastManager.add({
        type: "error",
        title: "Orchestra could not start",
        description:
          library.snapshot === null
            ? "The Orchestra library could not be read. Turn Orchestra off or try again."
            : "Choose an orchestration in the Orchestra menu, or turn Orchestra off.",
      });
    return outcome;
  };
}
