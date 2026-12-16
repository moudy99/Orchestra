import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts";
import { useMemo } from "react";
import { toastManager } from "~/components/ui/toast";
import { deriveProviderInstanceEntries } from "~/providerInstances";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "~/state/server";
import { designerSend } from "./designer";
import { orchestraEntry } from "./entry";
import {
  findOrchestration,
  orchestraBeforeSend,
  sha256,
  type SendContext,
  type Snapshot,
} from "./logic";
import { activityOf, threadRun } from "./runs";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useRunIndex,
  useThreadOrchestration,
} from "./state";

type SendInput = Pick<SendContext, "promptRef" | "applyPromptReplacementStable" | "runtimeMode"> &
  Readonly<{ phase: string }>;

const workingPhases: readonly string[] = ["running", "connecting"];

const designerEntry = orchestraEntry.replace(/conduct\.md$/, "designer.md");

function secureRandom() {
  return (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;
}

function libraryToken(snapshot: Snapshot | null) {
  if (snapshot === null) return "unread";
  const seen = snapshot.orchestrations.map((entry) => entry.id + "@" + entry.revision).sort();
  return sha256(seen.join(",")).slice(0, 12);
}

function useReadyModels(environmentId: EnvironmentId) {
  const providers =
    useAtomValue(serverEnvironment.providersValueAtom(environmentId)) ?? EMPTY_SERVER_PROVIDERS;
  return useMemo(
    () =>
      deriveProviderInstanceEntries(providers)
        .filter((entry) => entry.enabled && entry.isAvailable)
        .flatMap((entry) => entry.models.map((model) => entry.instanceId + "/" + model.slug)),
    [providers],
  );
}

export function useOrchestraSend(context: {
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
  gitCwd: string | null;
}) {
  const [enabled] = useOrchestraEnabled(
    context.environmentId,
    context.activeThreadId ?? context.draftId,
  );
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(
    context.environmentId,
    context.activeThreadId ?? context.draftId,
  );
  const library = useLibrary(null);
  const run = threadRun(useRunIndex(2000), context.activeThreadId, thread?.ticket);
  const models = useReadyModels(context.environmentId);
  const designer = (prompt: string) =>
    designerSend(prompt, {
      orchestration: (id) => {
        const found = findOrchestration(library.snapshot, id);
        return found === null ? null : { id, name: found.name, revision: found.revision };
      },
      thread: context.activeThreadId ?? "new",
      library: libraryToken(library.snapshot),
      models,
      entry: designerEntry,
    });
  return (input: SendInput) => {
    const outcome = orchestraBeforeSend({
      promptRef: input.promptRef,
      applyPromptReplacementStable: input.applyPromptReplacementStable,
      runtimeMode: input.runtimeMode,
      enabled,
      live: activityOf(run) !== null || workingPhases.includes(input.phase),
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
      designer,
    });
    if (outcome === "cancel")
      toastManager.add({
        type: "error",
        title: "Orchestra could not start",
        description: cancelReason(library.snapshot),
      });
    return outcome;
  };
}

function cancelReason(snapshot: Snapshot | null) {
  return snapshot === null
    ? "The Orchestra library could not be read. Turn Orchestra off or try again."
    : "Choose an orchestration in the Orchestra menu, or turn Orchestra off.";
}
