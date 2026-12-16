import type { EnvironmentId } from "@t3tools/contracts";
import { CheckIcon, CopyIcon, UsersIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { AgentLineup } from "./AgentLineup";
import {
  addExample,
  addedAgents,
  editChanges,
  editExample,
  editable,
  editedAgents,
  exampleRoute,
  promptParts,
} from "./howto";
import type { SnapshotAgent } from "./logic";
import { RouteStrip } from "./OrchestraMenuRun";

const steps: readonly Readonly<{ title: string; text: string }>[] = [
  {
    title: "Open a new thread",
    text: "Any project works. The designer only writes a proposal, never your code.",
  },
  {
    title: "Type /add-orch and describe the team",
    text: "Give each agent a name, a role, a model and what it may do, then the route and its loops. The example below shows the shape.",
  },
  {
    title: "Answer the designer's questions",
    text: "It asks about anything missing, then shows the whole plan.",
  },
  {
    title: "Choose Save when the thread asks",
    text: "Nothing is saved until you choose Save. The orchestration then shows under Definitions and in the composer's Orchestra menu.",
  },
];

export function OrchestraHowTo(props: { environmentId: EnvironmentId }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-2">
      <StepList />
      <AddExample environmentId={props.environmentId} />
      <EditExample environmentId={props.environmentId} />
    </div>
  );
}

function StepList() {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-3 rounded-xl border bg-card p-3">
          <StepNumber value={index + 1} />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{step.title}</span>
            <span className="text-xs text-muted-foreground">{step.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function AddExample(props: { environmentId: EnvironmentId }) {
  return (
    <Example
      title="Create one: a team of 4"
      lead="Paste it into a new thread's composer, then answer the designer."
      prompt={addExample}
    >
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-xs sm:grid-cols-[auto_1fr]">
        {promptParts.map((item) => (
          <div key={item.part} className="contents">
            <dt className="font-medium">{item.part}</dt>
            <dd className="text-muted-foreground">{item.meaning}</dd>
          </div>
        ))}
      </dl>
      <Result
        environmentId={props.environmentId}
        caption="After Save, the Orchestra menu shows it like this"
        name="Bug Squad"
        agents={addedAgents}
      />
    </Example>
  );
}

function EditExample(props: { environmentId: EnvironmentId }) {
  return (
    <Example
      title="Change one"
      lead="Type /edit-orch and its id, then list what to change. You can change:"
      prompt={editExample}
    >
      <ul className="flex flex-wrap gap-1.5">
        {editable.map((item) => (
          <li key={item} className="rounded-full border px-2 py-0.5 text-[11px]">
            {item}
          </li>
        ))}
      </ul>
      <Result
        environmentId={props.environmentId}
        caption="After Save it becomes revision 2"
        name="Bug Squad"
        agents={editedAgents}
      />
      <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
        {editChanges.map((change) => (
          <li key={change} className="flex gap-2">
            <CheckIcon
              aria-hidden
              className="mt-0.5 size-3 shrink-0 text-emerald-600 dark:text-emerald-400"
            />
            {change}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        An edit keeps the orchestration's id and name. Type /edit-orch alone to pick one from a
        list.
      </p>
    </Example>
  );
}

function StepNumber(props: { value: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
      {props.value}
    </span>
  );
}

function Example(props: { title: string; lead: string; prompt: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <span className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold">{props.title}</h3>
        <span className="text-xs text-muted-foreground">{props.lead}</span>
      </span>
      <CopyBlock text={props.prompt} label={"Copy the example: " + props.title} />
      {props.children}
    </section>
  );
}

function CopyBlock(props: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = () => {
    if (!navigator.clipboard) return;
    void navigator.clipboard.writeText(props.text).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1600);
      },
      () => setCopied(false),
    );
  };
  return (
    <div className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3">
      <code className="min-w-0 flex-1 whitespace-pre-wrap text-xs leading-relaxed">
        {props.text}
      </code>
      <Button size="xs" variant="outline" aria-label={props.label} onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </Button>
    </div>
  );
}

function Result(props: {
  environmentId: EnvironmentId;
  caption: string;
  name: string;
  agents: readonly SnapshotAgent[];
}) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs font-medium text-muted-foreground">{props.caption}</figcaption>
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs">
        <span className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
            <UsersIcon className="size-3.5" />
          </span>
          <span className="text-sm font-medium">{props.name}</span>
          <span className="ms-auto rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
            Example
          </span>
        </span>
        <RouteStrip route={exampleRoute} view={null} label={"Steps of the example " + props.name} />
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Team
        </span>
        <AgentLineup environmentId={props.environmentId} agents={props.agents} />
      </div>
    </figure>
  );
}
