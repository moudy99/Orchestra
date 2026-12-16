import type { EnvironmentId } from "@t3tools/contracts";
import { UsersIcon } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Dialog, DialogPopup, DialogTitle } from "~/components/ui/dialog";
import { cn } from "~/lib/utils";
import type { Snapshot } from "./logic";
import { OrchestraDefinitions } from "./OrchestraDefinitions";
import { OrchestraHowTo } from "./OrchestraHowTo";
import { OrchestraRuns, type ThreadRun } from "./OrchestraRuns";

export type WindowTab = "runs" | "definitions" | "how";

const tabs: readonly Readonly<{ id: WindowTab; label: string }>[] = [
  { id: "runs", label: "Runs" },
  { id: "definitions", label: "Definitions" },
  { id: "how", label: "How to add" },
];

export function OrchestraWindow(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  environmentId: EnvironmentId;
  snapshot: Snapshot | null;
  tab?: WindowTab;
  thread?: ThreadRun | null;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogPopup className="h-[min(48rem,88vh)] sm:max-w-6xl">
        {props.open ? <WindowBody {...props} /> : null}
      </DialogPopup>
    </Dialog>
  );
}

function WindowBody(props: {
  onOpenChange: (open: boolean) => void;
  environmentId: EnvironmentId;
  snapshot: Snapshot | null;
  tab?: WindowTab;
  thread?: ThreadRun | null;
}) {
  const [tab, setTab] = useState<WindowTab>(props.tab ?? "runs");
  const leave = () => props.onOpenChange(false);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
      <header className="flex flex-wrap items-center gap-3 pe-8">
        <span className="flex size-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <UsersIcon className="size-4" />
        </span>
        <DialogTitle className="text-base font-semibold">Orchestra</DialogTitle>
        <WindowTabs tab={tab} onChange={setTab} />
      </header>
      <div
        role="tabpanel"
        id="orchestra-panel"
        aria-labelledby={"orchestra-tab-" + tab}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {tab === "runs" ? (
          <OrchestraRuns
            environmentId={props.environmentId}
            snapshot={props.snapshot}
            thread={props.thread ?? null}
            onLeave={leave}
          />
        ) : null}
        {tab === "definitions" ? (
          <OrchestraDefinitions environmentId={props.environmentId} snapshot={props.snapshot} />
        ) : null}
        {tab === "how" ? <OrchestraHowTo environmentId={props.environmentId} /> : null}
      </div>
    </div>
  );
}

function WindowTabs(props: { tab: WindowTab; onChange: (tab: WindowTab) => void }) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((item) => item.id === props.tab);
    const keys: Readonly<Record<string, number>> = {
      ArrowRight: at + 1,
      ArrowLeft: at - 1 + tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = tabs[target % tabs.length];
    if (!next) return;
    props.onChange(next.id);
    document.getElementById("orchestra-tab-" + next.id)?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label="Orchestra"
      onKeyDown={move}
      className="ms-auto flex gap-1 rounded-lg bg-muted p-1"
    >
      {tabs.map((item) => (
        <button
          key={item.id}
          id={"orchestra-tab-" + item.id}
          type="button"
          role="tab"
          aria-selected={props.tab === item.id}
          aria-controls="orchestra-panel"
          tabIndex={props.tab === item.id ? 0 : -1}
          onClick={() => props.onChange(item.id)}
          className={cn(
            "cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            props.tab === item.id && "bg-background text-foreground shadow-xs",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
