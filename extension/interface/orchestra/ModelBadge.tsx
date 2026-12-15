import { useAtomValue } from "@effect/atom-react";
import { ProviderDriverKind, type EnvironmentId } from "@t3tools/contracts";
import { ProviderInstanceIcon } from "~/components/chat/ProviderInstanceIcon";
import { getTriggerDisplayModelName } from "~/components/chat/providerIconUtils";
import { deriveProviderInstanceEntries } from "~/providerInstances";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "~/state/server";
import type { Model } from "./logic";

export function ModelBadge(props: {
  environmentId: EnvironmentId;
  model: Model | null;
  fallbackName?: string;
}) {
  const providers =
    useAtomValue(serverEnvironment.providersValueAtom(props.environmentId)) ??
    EMPTY_SERVER_PROVIDERS;
  const model = props.model;
  if (model === null)
    return (
      <span className="text-xs opacity-70">{props.fallbackName ?? "model chosen at run time"}</span>
    );
  const entry = deriveProviderInstanceEntries(providers).find(
    (candidate) => candidate.instanceId === model.instanceId,
  );
  const known = entry?.models.find((candidate) => candidate.slug === model.model);
  const name =
    known === undefined ? model.model : getTriggerDisplayModelName(known, entry?.driverKind);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <ProviderInstanceIcon
        driverKind={entry?.driverKind ?? ProviderDriverKind.make(model.instanceId)}
        displayName={entry?.displayName ?? model.instanceId}
        accentColor={entry?.accentColor}
        size="compact"
      />
      <span className="truncate text-xs">{name}</span>
    </span>
  );
}
