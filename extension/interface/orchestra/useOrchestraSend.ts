import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts";
import { useMemo } from "react";
import { toastManager } from "~/components/ui/toast";
import { deriveProviderInstanceEntries } from "~/providerInstances";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "~/state/server";
import { designerSend } from "./designer";
import { orchestraEntry } from "./entry";
import {
  defaultOrchestrationId,
  findOrchestration,
  orchestraBeforeSend,
  sha256,
  type SendContext,
  type Snapshot,
} from "./logic";
import { followUp, threadLive, threadRun } from "./runs";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useRunCatalog,
  useThreadOrchestration,
} from "./state";

type SendInput = Pick<SendContext, "promptRef" | "applyPromptReplacementStable" | "runtimeMode"> &
  Readonly<{ phase: string }>;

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

function designerCall(
  prompt: string,
  input: { thread: string | null; snapshot: Snapshot | null; models: readonly string[] },
) {
  return designerSend(prompt, {
    orchestration: (id) => {
      const found = findOrchestration(input.snapshot, id);
      return found === null ? null : { id, name: found.name, revision: found.revision };
    },
    thread: input.thread ?? "new",
    library: libraryToken(input.snapshot),
    models: input.models,
    entry: designerEntry,
  });
}

function switchOffForDesigner(setEnabled: (value: boolean) => void) {
  setEnabled(false);
  toastManager.add({
    type: "info",
    title: "Orchestra is off in this thread",
    description: "Your replies go to the designer. Turn Orchestra on again to start a run.",
  });
}

export function useOrchestraSend(context: {
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
  gitCwd: string | null;
}) {
  const key = context.activeThreadId ?? context.draftId;
  const [enabled, setEnabled] = useOrchestraEnabled(context.environmentId, key);
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(context.environmentId, key);
  const { snapshot } = useLibrary(5000);
  const catalog = useRunCatalog();
  const run = threadRun(catalog?.runs ?? [], context.activeThreadId, thread?.ticket);
  const models = useReadyModels(context.environmentId);
  return (input: SendInput) => {
    const saved =
      thread?.ticket && !catalog?.knownTickets.has(thread.ticket) ? thread.ticket : undefined;
    const ticket = followUp(run, context.activeThreadId, input.phase, saved, catalog === null);
    const outcome = orchestraBeforeSend({
      promptRef: input.promptRef,
      applyPromptReplacementStable: input.applyPromptReplacementStable,
      runtimeMode: input.runtimeMode,
      enabled,
      live: ticket === undefined && threadLive(run, input.phase),
      resumeTicket: ticket,
      environmentId: context.environmentId,
      activeThreadId: context.activeThreadId,
      draftId: context.draftId,
      gitCwd: context.gitCwd,
      snapshot,
      defaultId: defaultOrchestrationId(snapshot, fallback),
      threadEntry: thread,
      entry: orchestraEntry,
      now: new Date(),
      random: secureRandom,
      store: setThread,
      designer: (prompt) =>
        designerCall(prompt, { thread: context.activeThreadId, snapshot, models }),
      designing: () => {
        if (enabled) switchOffForDesigner(setEnabled);
      },
    });
    if (outcome === "cancel")
      toastManager.add({
        type: "error",
        title: ticket === null ? "Checking the previous run" : "Orchestra could not start",
        description:
          ticket === null
            ? "Your draft is unchanged. Send again when the run list loads."
            : cancelReason(snapshot),
      });
    return outcome;
  };
}

function cancelReason(snapshot: Snapshot | null) {
  return snapshot === null
    ? "The Orchestra library could not be read. Turn Orchestra off or try again."
    : "Choose an orchestration in the Orchestra menu, or turn Orchestra off.";
}
