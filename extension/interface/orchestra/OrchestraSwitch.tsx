import type { EnvironmentId } from "@t3tools/contracts";
import { UsersIcon } from "lucide-react";
import { useState } from "react";
import { ComposerControl } from "~/components/chat/ComposerControl";
import { Button } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { Switch } from "~/components/ui/switch";
import { AgentLineup } from "./AgentLineup";
import { currentNode, findOrchestration, rolesAt, type SnapshotOrchestration } from "./logic";
import { OrchestraRunDialog } from "./OrchestraRunDialog";
import {
  useDefaultOrchestration,
  useLibrary,
  useOrchestraEnabled,
  useThreadOrchestration,
} from "./state";
import { useThreadRun } from "./useThreadRun";

export type SwitchContext = Readonly<{
  environmentId: EnvironmentId;
  activeThreadId: string | null;
  draftId: string | null;
}>;

export function OrchestraSwitch(props: { ctx: SwitchContext }) {
  const { environmentId, activeThreadId, draftId } = props.ctx;
  const [enabled, setEnabled] = useOrchestraEnabled();
  const [fallback] = useDefaultOrchestration();
  const [thread, setThread] = useThreadOrchestration(environmentId, activeThreadId ?? draftId);
  const library = useLibrary(30_000);
  const { run, detail } = useThreadRun(environmentId, activeThreadId, thread);
  const [dialog, setDialog] = useState(false);
  const chosenId = thread?.orchestration ?? fallback;
  const chosen = findOrchestration(library.snapshot, chosenId);
  const missing = library.snapshot !== null && chosenId !== null && chosen === null;
  const locked = thread?.startedAt !== undefined;
  const options = (library.snapshot?.orchestrations ?? []).filter(
    (item) => !item.archived && !item.damaged,
  );
  const choose = (id: string) => {
    const picked = findOrchestration(library.snapshot, id);
    if (picked) setThread({ orchestration: picked.id, revision: picked.revision });
  };
  const label = enabled ? (chosen?.name ?? "Orchestra") : "Orchestra";

  return (
    <>
      <Popover>
        <SwitchTrigger enabled={enabled} label={label} />
        <PopoverPopup side="top" align="start" width="lg">
          <div className="flex items-center justify-between gap-3 px-1">
            <PopoverTitle className="text-sm font-medium">Orchestra</PopoverTitle>
            <Switch
              aria-label="Use Orchestra for new threads"
              checked={enabled}
              onCheckedChange={(value: boolean) => setEnabled(value)}
            />
          </div>
          <SwitchWarnings error={library.error} missing={missing} />
          <OrchestrationSelect
            options={options}
            value={chosen?.id ?? ""}
            locked={locked}
            onChange={choose}
          />
          <ChosenDetails
            environmentId={environmentId}
            chosen={chosen}
            current={rolesAt(chosen, detail === null ? null : currentNode(detail))}
          />
          {run === null ? null : <RunLine status={run.status} onOpen={() => setDialog(true)} />}
        </PopoverPopup>
      </Popover>
      <OrchestraRunDialog
        open={dialog}
        onOpenChange={setDialog}
        environmentId={environmentId}
        threadId={activeThreadId}
        snapshot={library.snapshot}
        entry={thread}
      />
    </>
  );
}

function OrchestrationSelect(props: {
  options: readonly SnapshotOrchestration[];
  value: string;
  locked: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 px-1 pt-3 text-xs">
      <span className="text-muted-foreground">
        {props.locked ? "Orchestration in use" : "Orchestration for this thread"}
      </span>
      <select
        className="rounded border border-border bg-background px-1.5 py-1 text-xs"
        disabled={props.locked}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      >
        {props.value === "" ? <option value="">Choose an orchestration</option> : null}
        {props.options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function SwitchTrigger(props: { enabled: boolean; label: string }) {
  const { enabled, label } = props;
  return (
    <SharedTooltipTrigger
      render={<span className="flex shrink-0" />}
      label={enabled ? "Orchestra is on" : "Orchestra is off"}
    >
      <PopoverTrigger
        render={
          <ComposerControl
            size="xs"
            aria-pressed={enabled}
            aria-label={enabled ? "Orchestra is on: " + label : "Orchestra is off"}
            className={enabled ? undefined : "opacity-64"}
          />
        }
      >
        <UsersIcon />
        <span data-composer-control-label>{label}</span>
      </PopoverTrigger>
    </SharedTooltipTrigger>
  );
}

function SwitchWarnings(props: { error: string | null; missing: boolean }) {
  return (
    <>
      {props.error === null ? null : (
        <p className="px-1 pt-2 text-xs text-destructive">{props.error}</p>
      )}
      {props.missing ? (
        <p className="px-1 pt-2 text-xs text-destructive">
          The chosen orchestration is no longer in the library. Choose another one.
        </p>
      ) : null}
    </>
  );
}

function RunLine(props: { status: string; onOpen: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-1 pt-3">
      <span className="text-xs text-muted-foreground">Run {props.status}</span>
      <Button size="xs" variant="outline" onClick={props.onOpen}>
        Open run
      </Button>
    </div>
  );
}

function ChosenDetails(props: {
  environmentId: EnvironmentId;
  chosen: SnapshotOrchestration | null;
  current: readonly string[];
}) {
  return (
    <>
      <div className="px-1 pt-3">
        <AgentLineup
          environmentId={props.environmentId}
          agents={props.chosen?.agents ?? []}
          current={props.current}
        />
      </div>
      <p className="px-1 pt-3 text-xs text-muted-foreground">
        {props.chosen?.approval === "follow-thread"
          ? "Approval is automatic in Auto or Full access threads"
          : "You approve the scope in the app"}
      </p>
    </>
  );
}
