import { useAtomValue } from "jotai";
import { serverEnvironment } from "~/environment";
import { ProviderInstanceIcon } from "~/components/chat/ProviderInstanceIcon";
import { getTriggerDisplayModelName } from "~/components/chat/providerIconUtils";
import { deriveProviderInstanceEntries } from "~/providerInstances";
import type { Model } from "./logic";

export function ModelBadge(props: {
  environmentId: string;
  model: Model | null;
  fallbackName?: string;
}) {
  const providers = useAtomValue(serverEnvironment.providersValueAtom(props.environmentId));
  const entries = deriveProviderInstanceEntries(providers);
  const entry = props.model
    ? entries.find((candidate) => candidate.instanceId === props.model?.instanceId)
    : undefined;
  const name = props.model
    ? getTriggerDisplayModelName({ model: props.model.model }, entry?.driverKind)
    : (props.fallbackName ?? "model chosen at run time");
  if (!entry || !props.model) return <span className="text-xs opacity-70">{name}</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <ProviderInstanceIcon
        driverKind={entry.driverKind}
        displayName={entry.displayName}
        size="compact"
      />
      <span className="text-xs">{name}</span>
    </span>
  );
}
