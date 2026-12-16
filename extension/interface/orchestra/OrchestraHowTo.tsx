import type { EnvironmentId } from "@t3tools/contracts";
import { CheckIcon, CopyIcon, PencilIcon, PlusIcon, UsersIcon } from "lucide-react";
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
import { OrchestraTabPanel, OrchestraTabs, rise, riseDelay, type TabItem } from "./OrchestraTabs";

type Step = Readonly<{ title: string; text: string }>;
type HowTab = "add" | "edit";

const howTabs: readonly TabItem<HowTab>[] = [
  { id: "add", label: "Create one", icon: <PlusIcon aria-hidden /> },
  { id: "edit", label: "Change one", icon: <PencilIcon aria-hidden /> },
];

const addSteps: readonly Step[] = [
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

const editSteps: readonly Step[] = [
  {
    title: "Open a new thread",
    text: "The orchestration you change keeps working until you save.",
  },
  {
    title: "Type /edit-orch and its id",
    text: "Then list what to change, one numbered line each. Type /edit-orch alone to pick one from a list.",
  },
  {
    title: "Answer the designer's questions",
    text: "It shows the whole plan again with your changes in it.",
  },
  {
    title: "Choose Save when the thread asks",
    text: "It becomes the next revision. The id and name stay the same.",
  },
];

export function OrchestraHowTo(props: { environmentId: EnvironmentId }) {
  const [tab, setTab] = useState<HowTab>("add");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-1">
      <OrchestraTabs
        label="How to add"
        prefix="orchestra-how"
        items={howTabs}
        value={tab}
        onChange={setTab}
        className="self-center"
      />
      <OrchestraTabPanel prefix="orchestra-how" value={tab} className="flex flex-col gap-6">
        {tab === "add" ? (
          <AddExample environmentId={props.environmentId} />
        ) : (
          <EditExample environmentId={props.environmentId} />
        )}
      </OrchestraTabPanel>
    </div>
  );
}

function AddExample(props: { environmentId: EnvironmentId }) {
  return (
    <>
      <StepList steps={addSteps} />
      <Example
        title="Example: a team of 4"
        lead="Paste it into a new thread's composer, then answer the designer."
        prompt={addExample}
        at={4}
      >
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-xl border border-dashed p-3 text-xs sm:grid-cols-[auto_1fr]">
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
          revision={1}
          agents={addedAgents}
        />
      </Example>
    </>
  );
}

function EditExample(props: { environmentId: EnvironmentId }) {
  return (
    <>
      <StepList steps={editSteps} />
      <section className={"flex flex-col gap-2 " + rise} style={riseDelay(4)}>
        <h3 className="text-sm font-semibold">What you can change</h3>
        <ul className="flex flex-wrap gap-1.5">
          {editable.map((item, index) => (
            <li
              key={item}
              className={
                "rounded-full border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-0.5 text-[11px] " +
                rise
              }
              style={riseDelay(5 + index)}
            >
              {item}
            </li>
          ))}
        </ul>
      </section>
      <Example
        title="Example: change Bug Squad"
        lead="One numbered line for each change."
        prompt={editExample}
        at={6}
      >
        <Result
          environmentId={props.environmentId}
          caption="After Save it becomes revision 2"
          name="Bug Squad"
          revision={2}
          agents={editedAgents}
        />
        <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          {editChanges.map((change, index) => (
            <li key={change} className={"flex gap-2 " + rise} style={riseDelay(8 + index)}>
              <CheckIcon
                aria-hidden
                className="mt-0.5 size-3.5 shrink-0 rounded-full bg-emerald-500/15 p-0.5 text-emerald-600 dark:text-emerald-400"
              />
              {change}
            </li>
          ))}
        </ul>
      </Example>
    </>
  );
}

function StepList(props: { steps: readonly Step[] }) {
  return (
    <ol className="relative flex flex-col gap-2">
      <span
        aria-hidden
        className="absolute inset-y-4 start-[1.375rem] w-px bg-linear-to-b from-emerald-500/40 to-emerald-500/0"
      />
      {props.steps.map((step, index) => (
        <li
          key={step.title}
          className={
            "group relative flex gap-3 rounded-xl border bg-card/60 p-3 hover:border-emerald-500/30 hover:bg-card " +
            rise
          }
          style={riseDelay(index)}
        >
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

function StepNumber(props: { value: number }) {
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-emerald-700 to-teal-700 text-xs font-semibold text-white shadow-sm shadow-emerald-500/30 transition-transform duration-300 ease-drawer group-hover:scale-110 motion-reduce:transition-none">
      {props.value}
    </span>
  );
}

function Example(props: {
  title: string;
  lead: string;
  prompt: string;
  at: number;
  children: ReactNode;
}) {
  return (
    <section className={"flex flex-col gap-3 " + rise} style={riseDelay(props.at)}>
      <span className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold">{props.title}</h3>
        <span className="text-xs text-muted-foreground">{props.lead}</span>
      </span>
      <PromptBlock text={props.prompt} label={"Copy the example: " + props.title} />
      {props.children}
    </section>
  );
}

function PromptBlock(props: { text: string; label: string }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-muted/30 shadow-xs">
      <div className="flex items-center gap-2 border-b bg-muted/50 px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Prompt
        </span>
        <CopyButton text={props.text} label={props.label} />
      </div>
      <code className="flex flex-col gap-1.5 p-3 text-xs leading-relaxed">
        {props.text.split("\n").map((line, index) => (
          <span key={line} className={rise} style={riseDelay(index)}>
            <PromptLine line={line} />
          </span>
        ))}
      </code>
    </div>
  );
}

function PromptLine(props: { line: string }) {
  const numbered = /^(\d+)\. (.*)$/.exec(props.line);
  if (numbered) {
    return (
      <span className="flex gap-2 ps-1">
        <span className="font-semibold text-emerald-700 dark:text-emerald-300">{numbered[1]}.</span>
        <span>{numbered[2]}</span>
      </span>
    );
  }
  const lead = /^(\/[a-z-]+|[A-Z][a-z]+:)(.*)$/.exec(props.line);
  if (!lead) return <>{props.line}</>;
  return (
    <>
      <span className="font-semibold text-emerald-700 dark:text-emerald-300">{lead[1]}</span>
      {lead[2]}
    </>
  );
}

function CopyButton(props: { text: string; label: string }) {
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
    <Button size="xs" variant="ghost" className="ms-auto" aria-label={props.label} onClick={copy}>
      {copied ? <CheckIcon className="text-emerald-600 dark:text-emerald-400" /> : <CopyIcon />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

function Result(props: {
  environmentId: EnvironmentId;
  caption: string;
  name: string;
  revision: number;
  agents: readonly SnapshotAgent[];
}) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span aria-hidden className="h-px w-4 bg-emerald-500/50" />
        {props.caption}
      </figcaption>
      <div className="relative flex flex-col gap-3 overflow-hidden rounded-xl border bg-card p-3 shadow-sm transition-shadow duration-300 hover:shadow-md">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-500/60 to-transparent"
        />
        <span className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-br from-emerald-400 to-teal-600 text-white shadow-sm">
            <UsersIcon className="size-3.5" />
          </span>
          <span className="text-sm font-medium">{props.name}</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            rev {props.revision}
          </span>
          <span className="ms-auto rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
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
