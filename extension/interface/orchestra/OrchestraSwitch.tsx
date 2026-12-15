import type { EnvironmentId } from "@t3tools/contracts";
import { UsersIcon } from "lucide-react";
import { ComposerControl } from "~/components/chat/ComposerControl";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { Switch } from "~/components/ui/switch";
import { AgentLineup } from "./AgentLineup";
import { findOrchestration } from "./logic";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useThreadOrchestration,
} from "./state";

import type { SnapshotAgent, SnapshotOrchestration } from "./logic";

export type SwitchContext = Readonly<{
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  activeThread: unknown;
  routeKind: string;
  draftId: string | null;
  gitCwd: string | null;
}>;

export function OrchestraSwitch(props: { ctx: SwitchContext }) {
  const [enabled, setEnabled] = useOrchestraEnabled();
  const [fallback, setFallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(
    props.ctx.environmentId,
    props.ctx.activeThreadId ?? props.ctx.draftId,
  );
  const library = useLibrary(30_000);
  const choose = (id: string) => {
    setThread({
      orchestration: id,
      revision: findOrchestration(library.snapshot, id)?.revision ?? 1,
    });
    setFallback(id);
  };
  const chosen = findOrchestration(library.snapshot, thread?.orchestration ?? fallback);
  const damaged =
    thread?.orchestration !== undefined && thread?.orchestration !== null && chosen === null;
  const locked = thread?.startedAt !== undefined && thread?.startedAt !== null;
  const options = (library.snapshot?.orchestrations ?? []).filter((item) => !item.archived);

  return (
    <Popover>
      <SharedTooltipTrigger label={enabled ? "Orchestra is on" : "Orchestra is off"}>
        <PopoverTrigger
          render={
            <ComposerControl
              size="xs"
              aria-pressed={enabled}
              aria-label={enabled ? "Orchestra is on" : "Orchestra is off"}
              className={enabled ? undefined : "opacity-64"}
            />
          }
        >
          <UsersIcon />
          <span data-composer-control-label>
            {enabled ? (chosen?.name ?? "Orchestra") : "Orchestra"}
          </span>
        </PopoverTrigger>
      </SharedTooltipTrigger>
      <OrchestraPanel
        context={props.ctx}
        enabled={enabled}
        setEnabled={setEnabled}
        chosenId={chosen?.id ?? ""}
        choose={choose}
        locked={locked}
        damaged={damaged}
        error={library.error}
        options={options}
        agents={chosen?.agents ?? []}
        approval={chosen?.approval}
      />
    </Popover>
  );
}

function OrchestraPanel(props: {
  context: SwitchContext;
  enabled: boolean;
  setEnabled: (value: boolean) => void;
  chosenId: string;
  choose: (id: string) => void;
  locked: boolean;
  damaged: boolean;
  error: string | null;
  options: readonly SnapshotOrchestration[];
  agents: readonly SnapshotAgent[];
  approval: "always" | "follow-thread" | undefined;
}) {
  return (
    <PopoverPopup width="lg" variant="panel">
      <div className="flex items-center justify-between gap-3 px-1">
        <PopoverTitle className="text-sm font-medium">Orchestra</PopoverTitle>
        <Switch
          aria-label="Orchestra"
          checked={props.enabled}
          onCheckedChange={(value: boolean) => props.setEnabled(value)}
        />
      </div>
      {props.error === null ? null : (
        <p className="px-1 pt-2 text-xs text-destructive">{props.error}</p>
      )}
      {props.damaged ? (
        <p className="px-1 pt-2 text-xs text-destructive">
          The orchestration this thread chose is no longer in the library.
        </p>
      ) : null}
      <label className="flex flex-col gap-1 px-1 pt-3 text-xs">
        <span className="opacity-70">Orchestration</span>
        <select
          className="rounded border border-border bg-background px-1.5 py-1 text-xs"
          aria-label="Orchestration for this thread"
          disabled={props.locked}
          value={props.chosenId}
          onChange={(event) => props.choose(event.target.value)}
        >
          {props.options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <OrchestraPanelFooter
        environmentId={props.context.environmentId}
        agents={props.agents}
        approval={props.approval}
      />
    </PopoverPopup>
  );
}

function OrchestraPanelFooter(props: {
  environmentId: EnvironmentId;
  agents: readonly SnapshotAgent[];
  approval: "always" | "follow-thread" | undefined;
}) {
  return (
    <>
      <div className="px-1 pt-3">
        <AgentLineup environmentId={props.environmentId} agents={props.agents} />
      </div>
      <p className="px-1 pt-3 text-xs opacity-70">
        {props.approval === "follow-thread"
          ? "Approval is automatic in Auto or Full access threads"
          : "You approve the scope in the app"}
      </p>
    </>
  );
}
