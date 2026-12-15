import type { EnvironmentId } from "@t3tools/contracts";
import { CheckIcon, CopyIcon, UsersIcon } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Button } from "~/components/ui/button";
import { Dialog, DialogPopup, DialogTitle } from "~/components/ui/dialog";
import { cn } from "~/lib/utils";
import type { Snapshot } from "./logic";
import { OrchestraDefinitions } from "./OrchestraDefinitions";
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
        {tab === "how" ? <HowToAdd /> : null}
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

const example =
  "/add-orch A coder and a reviewer. The coder uses GPT, the reviewer uses Opus. " +
  "Send the change back to the coder when the review scores above 5, at most 3 times.";

const steps: readonly Readonly<{ title: string; text: string }>[] = [
  {
    title: "Open a new thread",
    text: "Any project works. The designer only writes a proposal, never your code.",
  },
  {
    title: "Type /add-orch and describe the team",
    text: "Say which agents you want, the model for each one, the order they work in, when work goes back for fixes and how many times, and whether you approve the scope yourself.",
  },
  {
    title: "Answer the designer's questions",
    text: "It asks about anything missing, then shows the whole plan. Reply yes to create it.",
  },
  {
    title: "Choose Save under Runs › Designer saves",
    text: "Nothing is saved until you choose Save. The new orchestration then shows under Definitions and in the composer's Orchestra menu. To change one later, type /edit-orch followed by its id.",
  },
];

function HowToAdd() {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    void navigator.clipboard.writeText(example).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      },
      () => setCopied(false),
    );
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-2">
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-xl border bg-card p-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {index + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">{step.title}</span>
              <span className="text-xs text-muted-foreground">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <section className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">Example</span>
        <div className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3">
          <code className="min-w-0 flex-1 whitespace-pre-wrap text-xs">{example}</code>
          <Button size="xs" variant="outline" onClick={copy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          To change an existing one, type /edit-orch followed by its id and what to change.
        </p>
      </section>
    </div>
  );
}
