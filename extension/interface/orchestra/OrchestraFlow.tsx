import type { EnvironmentId } from "@t3tools/contracts";
import { ArrowDownIcon, CircleCheckIcon, RotateCcwIcon, ShieldCheckIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "~/lib/utils";
import { AgentAvatar } from "./AgentLineup";
import { agentLabel, flowOf, type FlowStep, type Model, type SnapshotOrchestration } from "./logic";
import { ModelBadge } from "./ModelBadge";

const stepTitles: Readonly<Record<string, string>> = {
  requirements: "Gather the requirements",
  human: "You answer open questions",
  design: "Plan the change",
  change: "Write the code",
  inspect: "Review the code",
  "score-review": "Score the review",
  "parallel-tests": "Test in parallel",
  "validate-bugs": "Check the bugs found",
  summarize: "Write the final report",
};

function titleOf(kind: string, label: string, node: string) {
  return label === node ? (stepTitles[kind] ?? label) : label;
}

function entrance(index: number): CSSProperties {
  return { transitionDelay: index * 45 + "ms" };
}

export function OrchestraFlow(props: {
  environmentId: EnvironmentId;
  orchestration: SnapshotOrchestration;
  chosen?: Readonly<Record<string, Model>>;
}) {
  const steps = flowOf(props.orchestration);
  if (steps.length === 0)
    return <p className="text-sm text-muted-foreground">This orchestration has no steps.</p>;
  return (
    <ol className="flex flex-col items-center" aria-label="Route">
      {steps.map((step, index) => (
        <FlowItem
          key={step.node}
          environmentId={props.environmentId}
          step={step}
          index={index}
          {...(props.chosen ? { chosen: props.chosen } : {})}
        />
      ))}
      <li
        style={entrance(steps.length)}
        className="flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success-foreground transition duration-500 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
      >
        <CircleCheckIcon className="size-3.5" />
        Done
      </li>
    </ol>
  );
}

function FlowItem(props: {
  environmentId: EnvironmentId;
  step: FlowStep;
  index: number;
  chosen?: Readonly<Record<string, Model>>;
}) {
  const { step, index } = props;
  const human = step.kind === "human";
  return (
    <li
      style={entrance(index)}
      className="flex w-full flex-col items-center transition duration-500 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
    >
      <div
        className={cn(
          "w-full max-w-xl rounded-xl border bg-card p-3 shadow-xs transition-colors hover:border-primary/40",
          human && "border-warning/40 bg-warning/5",
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {titleOf(step.kind, step.label, step.node)}
          </span>
          {human ? <ShieldCheckIcon className="size-4 text-warning-foreground" /> : null}
        </div>
        <StepAgents {...props} />
        <StepLoops step={step} />
      </div>
      <Connector label={step.next} />
    </li>
  );
}

function StepAgents(props: {
  environmentId: EnvironmentId;
  step: FlowStep;
  chosen?: Readonly<Record<string, Model>>;
}) {
  if (props.step.kind === "human")
    return (
      <p className="mt-2 ps-8.5 text-xs text-muted-foreground">
        {props.step.confirm
          ? "You approve the plan or ask for changes."
          : "You are asked only when the analyst has open questions."}
      </p>
    );
  if (props.step.agents.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5 ps-8.5">
      {props.step.agents.map((agent) => (
        <li
          key={agent.role}
          className="flex min-w-0 items-center gap-1.5 rounded-lg border bg-muted/40 py-1 pe-2 ps-1"
        >
          <AgentAvatar name={agent.nickname ?? agent.name} />
          <span className="truncate text-xs font-medium">{agentLabel(agent)}</span>
          <span aria-hidden className="text-muted-foreground/50">
            ·
          </span>
          <ModelBadge
            environmentId={props.environmentId}
            model={props.chosen?.[agent.role] ?? agent.model}
          />
        </li>
      ))}
    </ul>
  );
}

function StepLoops(props: { step: FlowStep }) {
  if (props.step.loops.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-col gap-1 ps-8.5">
      {props.step.loops.map((loop) => (
        <li
          key={loop.outcome}
          className="flex w-fit items-center gap-1.5 rounded-md bg-info/10 px-2 py-0.5 text-[11px] text-info-foreground"
        >
          <RotateCcwIcon className="size-3" />
          On {loop.outcome}, {loop.back ? "back" : "go"} to{" "}
          {titleOf(loop.toKind, loop.to, loop.toNode)}
          {loop.limit === undefined ? "" : " · up to " + loop.limit + " times"}
        </li>
      ))}
    </ul>
  );
}

function Connector(props: { label: string | null }) {
  return (
    <div className="flex flex-col items-center py-1 text-muted-foreground/70" aria-hidden>
      <span className="h-3 w-px bg-border" />
      {props.label ? <span className="text-[10px] leading-4">{props.label}</span> : null}
      <ArrowDownIcon className="size-3.5" />
    </div>
  );
}
