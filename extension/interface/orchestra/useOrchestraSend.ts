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

const designerEntry = orchestraEntry.replace(/call\.md$/, "designer.md");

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
  const [enabled] = useOrchestraEnabled();
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(
    context.environmentId,
    context.activeThreadId ?? context.draftId,
  );
  const library = useLibrary(null);
  const models = useReadyModels(context.environmentId);
  const designer = (prompt: string) =>
    designerSend(prompt, {
      orchestration: (id) => {
        const found = findOrchestration(library.snapshot, id);
        return found === null ? null : { name: found.name, revision: found.revision };
      },
      thread: context.activeThreadId ?? "new",
      library: libraryToken(library.snapshot),
      models,
      entry: designerEntry,
    });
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
      designer,
    });
    if (outcome === "cancel")
      toastManager.add({
        type: "error",
        title: "Orchestra could not start",
        description: cancelReason(input.promptRef.current, library.snapshot),
      });
    return outcome;
  };
}

function cancelReason(prompt: string, snapshot: Snapshot | null) {
  if (prompt.trim().startsWith("/edit-orch"))
    return "No orchestration with that id. Pick one from the list.";
  return snapshot === null
    ? "The Orchestra library could not be read. Turn Orchestra off or try again."
    : "Choose an orchestration in the Orchestra menu, or turn Orchestra off.";
}
