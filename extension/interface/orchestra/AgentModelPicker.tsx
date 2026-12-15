import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId, ProviderInstanceId } from "@t3tools/contracts";
import { useMemo } from "react";
import { ProviderModelPicker } from "~/components/chat/ProviderModelPicker";
import { useEnvironmentSettings } from "~/hooks/useSettings";
import { getAppModelOptionsForInstance, type AppModelOption } from "~/modelSelection";
import { deriveProviderInstanceEntries } from "~/providerInstances";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "~/state/server";
import type { Model } from "./logic";
import { ModelBadge } from "./ModelBadge";

function labelOf(current: Model | null, known: boolean) {
  if (current === null) return "Choose a model";
  return known ? null : current.model + " (unavailable)";
}

export function AgentModelPicker(props: {
  environmentId: EnvironmentId;
  agentName: string;
  model: Model | null;
  onChange: (model: Model) => void;
}) {
  const providers =
    useAtomValue(serverEnvironment.providersValueAtom(props.environmentId)) ??
    EMPTY_SERVER_PROVIDERS;
  const settings = useEnvironmentSettings(props.environmentId);
  const entries = useMemo(() => deriveProviderInstanceEntries(providers), [providers]);
  const current = props.model;
  const options = useMemo(() => {
    const byInstance = new Map<ProviderInstanceId, readonly AppModelOption[]>();
    for (const entry of entries) {
      const selected =
        current !== null && entry.instanceId === current.instanceId ? current.model : null;
      byInstance.set(entry.instanceId, getAppModelOptionsForInstance(settings, entry, selected));
    }
    return byInstance;
  }, [entries, settings, current]);
  const own = entries.find((entry) => entry.instanceId === current?.instanceId);
  const active = own ?? entries.find((entry) => entry.enabled) ?? entries[0];
  const label = labelOf(current, own !== undefined);
  if (active === undefined)
    return <ModelBadge environmentId={props.environmentId} model={current} />;
  return (
    <ProviderModelPicker
      environmentId={props.environmentId}
      activeInstanceId={active.instanceId}
      model={current?.model ?? ""}
      lockedProvider={null}
      instanceEntries={entries}
      modelOptionsByInstance={options}
      size="xs"
      compact
      popupAlign="end"
      {...(label === null ? {} : { triggerLabel: label })}
      triggerAriaLabel={
        "Model for " + props.agentName + ": " + (label ?? current?.model ?? "none chosen")
      }
      onInstanceModelChange={(instanceId, model) => props.onChange({ instanceId, model })}
    />
  );
}
