import { PlusIcon, UsersIcon } from "lucide-react";
import { useState } from "react";
import type { EnvironmentId } from "@t3tools/contracts";
import { SettingsPageContainer, SettingsSection } from "~/components/settings/settingsLayout";
import { Button } from "~/components/ui/button";
import { OrchestrationCard } from "./OrchestrationCard";
import { OrchestrationDetails } from "./OrchestrationDetails";
import { defaultStatus, findOrchestration, visibleOrchestrations } from "./logic";
import { useDefaultOrchestration, useLibrary, useOrchestraEnabled } from "./state";
import { useDesignerDraft } from "./useDesignerDraft";

export function OrchestraSettingsPage(props: { environmentId: EnvironmentId }) {
  const library = useLibrary(null);
  const [enabled, setEnabled] = useOrchestraEnabled();
  const [saved, setSaved] = useDefaultOrchestration();
  const [open, setOpen] = useState<string | null>(null);
  const status = defaultStatus(library.snapshot, saved);
  const listed = visibleOrchestrations(library.snapshot);
  return (
    <SettingsPageContainer>
      <SettingsSection
        title="Orchestra"
        icon={UsersIcon}
        description="Orchestra runs several agents on one request in a thread of its own."
      >
        <OrchestraPreferenceRows
          enabled={enabled}
          setEnabled={setEnabled}
          saved={saved}
          setSaved={setSaved}
          listed={listed}
          status={status}
        />
        <p className="px-2 py-1.5 text-xs opacity-70">
          {library.error ??
            listed.length +
              " orchestrations · updated " +
              (library.snapshot?.orchestrations[0]?.updatedAt ?? "unknown")}
        </p>
      </SettingsSection>
      <OrchestrationSection
        environmentId={props.environmentId}
        snapshot={library.snapshot}
        defaultId={status.chosen?.id ?? null}
        open={open}
        setOpen={setOpen}
      />
    </SettingsPageContainer>
  );
}

function OrchestrationSection(props: {
  environmentId: EnvironmentId;
  snapshot: ReturnType<typeof useLibrary>["snapshot"];
  defaultId: string | null;
  open: string | null;
  setOpen: (id: string | null) => void;
}) {
  const listed = visibleOrchestrations(props.snapshot);
  const archived = (props.snapshot?.orchestrations ?? []).filter((item) => item.archived);
  return (
    <SettingsSection
      title="Orchestrations"
      icon={UsersIcon}
      description="Pick one to see its route, its limits and its runs."
      headerAction={<CreateWithAddOrch />}
    >
      {listed.map((item) => (
        <OrchestrationCard
          key={item.id}
          environmentId={props.environmentId}
          orchestration={item}
          isDefault={item.id === props.defaultId}
          onOpen={() => props.setOpen(props.open === item.id ? null : item.id)}
        />
      ))}
      {props.open === null ? null : (
        <OrchestrationDetails
          environmentId={props.environmentId}
          orchestration={findOrchestration(props.snapshot, props.open)}
        />
      )}
      {archived.length === 0 ? null : (
        <details className="px-2 pt-2">
          <summary className="text-xs opacity-70">Show archived ({archived.length})</summary>
          {archived.map((item) => (
            <OrchestrationCard
              key={item.id}
              environmentId={props.environmentId}
              orchestration={item}
              isDefault={false}
              muted
              onOpen={() => props.setOpen(item.id)}
            />
          ))}
        </details>
      )}
    </SettingsSection>
  );
}

function OrchestraPreferenceRows(props: {
  enabled: boolean;
  setEnabled: (value: boolean) => void;
  saved: string | null;
  setSaved: (value: string) => void;
  listed: ReturnType<typeof visibleOrchestrations>;
  status: ReturnType<typeof defaultStatus>;
}) {
  return (
    <>
      <label className="flex items-center justify-between px-2 py-1.5 text-sm">
        <span>Use Orchestra in new threads</span>
        <input
          type="checkbox"
          aria-label="Use Orchestra in new threads"
          checked={props.enabled}
          onChange={(event) => props.setEnabled(event.target.checked)}
        />
      </label>
      <label className="flex items-center justify-between px-2 py-1.5 text-sm">
        <span>Default orchestration</span>
        <select
          aria-label="Default orchestration"
          className="rounded border border-border bg-background px-1.5 py-1 text-xs"
          value={props.status.ok ? (props.status.chosen?.id ?? "") : ""}
          onChange={(event) => props.setSaved(event.target.value)}
        >
          {props.listed.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      {status.ok ? null : (
        <p className="px-2 text-xs text-destructive">
          {(status.starter?.name ?? "The starter") + " is used until you choose another"}
        </p>
      )}
    </>
  );
}

function CreateWithAddOrch() {
  const designer = useDesignerDraft();
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="ghost-muted"
        size="xs"
        onClick={() => {
          void designer.start("/add-orch").then(async (opened) => {
            if (opened) return;
            const copied = await navigator.clipboard
              ?.writeText("/add-orch ")
              .then(() => true)
              .catch(() => false);
            setNote(copied ? "Command copied" : "Open a project first, then type /add-orch");
          });
        }}
      >
        <PlusIcon />
        Create with /add-orch
      </Button>
      {note === null ? null : <span className="text-xs text-muted-foreground">{note}</span>}
    </div>
  );
}
