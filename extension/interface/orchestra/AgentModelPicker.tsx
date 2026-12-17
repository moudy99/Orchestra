import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId, ProviderInstanceId } from "@t3tools/contracts";
import { useMessages } from "gt-react";
import { useMemo } from "react";
import {
  ComposerEffortColumn,
  describeComposerEffort,
} from "~/components/chat/ComposerModelEffort";
import { ProviderModelPicker } from "~/components/chat/ProviderModelPicker";
import type { TraitsSelectionInput } from "~/components/chat/TraitsPicker";
import { useEnvironmentSettings } from "~/hooks/useSettings";
import { getAppModelOptionsForInstance, type AppModelOption } from "~/modelSelection";
import { deriveProviderInstanceEntries, type ProviderInstanceEntry } from "~/providerInstances";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "~/state/server";
import { modelOf, type Model } from "./logic";
import { ModelBadge } from "./ModelBadge";

function labelOf(current: Model | null, known: boolean) {
  if (current === null) return "Choose a model";
  return known ? null : current.model + " (unavailable)";
}

function traitsOf(
  entry: ProviderInstanceEntry | undefined,
  current: Model | null,
  onChange: (model: Model) => void,
): TraitsSelectionInput | null {
  if (entry === undefined || current === null) return null;
  return {
    provider: entry.driverKind,
    instanceId: entry.instanceId,
    models: entry.models,
    model: current.model,
    modelOptions: current.options ?? [],
    allowPromptInjectedEffort: false,
    onModelOptionsChange: (options) =>
      onChange(modelOf(current.instanceId, current.model, options ?? [])),
  };
}

function useModelOptions(environmentId: EnvironmentId, current: Model | null) {
  const providers =
    useAtomValue(serverEnvironment.providersValueAtom(environmentId)) ?? EMPTY_SERVER_PROVIDERS;
  const settings = useEnvironmentSettings(environmentId);
  const entries = useMemo(() => deriveProviderInstanceEntries(providers), [providers]);
  const options = useMemo(() => {
    const byInstance = new Map<ProviderInstanceId, readonly AppModelOption[]>();
    for (const entry of entries) {
      const selected =
        current !== null && entry.instanceId === current.instanceId ? current.model : null;
      byInstance.set(entry.instanceId, getAppModelOptionsForInstance(settings, entry, selected));
    }
    return byInstance;
  }, [entries, settings, current]);
  return { entries, options, effortDisplay: settings.effortDisplay };
}

export function AgentModelPicker(props: {
  environmentId: EnvironmentId;
  agentName: string;
  model: Model | null;
  onChange: (model: Model) => void;
}) {
  const messages = useMessages();
  const current = props.model;
  const { entries, options, effortDisplay } = useModelOptions(props.environmentId, current);
  const own = entries.find((entry) => entry.instanceId === current?.instanceId);
  const active = own ?? entries.find((entry) => entry.enabled) ?? entries[0];
  const label = labelOf(current, own !== undefined);
  if (active === undefined)
    return <ModelBadge environmentId={props.environmentId} model={current} />;
  const traits = traitsOf(own, current, props.onChange);
  const effort = describeComposerEffort(traits, effortDisplay, "xs", messages);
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
      {...(traits === null
        ? {}
        : {
            effortColumn: <ComposerEffortColumn traits={traits} />,
            triggerSuffix: effort.suffix,
            triggerDetail: effort.detail,
          })}
      onInstanceModelChange={(instanceId, model) => props.onChange(modelOf(instanceId, model))}
    />
  );
}
