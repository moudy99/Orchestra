import type { EnvironmentId } from "@t3tools/contracts";
import { ActivityIcon, SparklesIcon, UsersIcon, WorkflowIcon } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogPopup, DialogTitle } from "~/components/ui/dialog";
import type { Snapshot } from "./logic";
import { OrchestraDefinitions } from "./OrchestraDefinitions";
import { OrchestraHowTo } from "./OrchestraHowTo";
import { OrchestraRuns, type ThreadRun } from "./OrchestraRuns";
import { OrchestraTabPanel, OrchestraTabs, type TabItem } from "./OrchestraTabs";

export type WindowTab = "runs" | "definitions" | "how";

const tabs: readonly TabItem<WindowTab>[] = [
  { id: "runs", label: "Runs", icon: <ActivityIcon aria-hidden /> },
  { id: "definitions", label: "Definitions", icon: <WorkflowIcon aria-hidden /> },
  { id: "how", label: "How to add", icon: <SparklesIcon aria-hidden /> },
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
      <DialogPopup className="h-[min(48rem,88vh)] overflow-hidden duration-300 ease-(--ease-drawer) data-starting-style:translate-y-3 data-starting-style:scale-95 data-ending-style:scale-95 motion-reduce:transition-opacity sm:max-w-6xl">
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
    <div className="relative flex min-h-0 flex-1 flex-col">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-emerald-500/10 via-emerald-500/[0.03] to-transparent"
      />
      <header className="relative flex flex-wrap items-center gap-3 border-b border-border/60 px-5 pt-5 pb-4 pe-12">
        <span className="relative flex size-10 items-center justify-center rounded-xl bg-linear-to-br from-emerald-400 to-teal-600 text-white shadow-md shadow-emerald-500/25 transition-[scale,rotate,opacity] duration-700 ease-drawer starting:-rotate-12 starting:scale-50 starting:opacity-0 motion-reduce:transition-none">
          <UsersIcon className="size-5" />
        </span>
        <span className="flex flex-col">
          <DialogTitle className="text-base font-semibold tracking-tight">Orchestra</DialogTitle>
          <span className="text-xs text-muted-foreground">A team of agents for one change</span>
        </span>
        <OrchestraTabs
          label="Orchestra"
          prefix="orchestra"
          items={tabs}
          value={tab}
          onChange={setTab}
          iconsOnPhone
          className="ms-auto"
        />
      </header>
      <OrchestraTabPanel
        prefix="orchestra"
        value={tab}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4"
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
      </OrchestraTabPanel>
    </div>
  );
}
