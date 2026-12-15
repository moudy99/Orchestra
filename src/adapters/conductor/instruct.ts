import type { AgentModel, Fields } from "../t3/runtime.ts";
import type { Ask, Choice, ConductPorts, Delegate, Journal, Target } from "./journal.ts";
import type { Pending } from "./runtime.ts";
import { describeShape, type Shape } from "./shape.ts";

export type Token = Readonly<{
  id: string;
  title?: string;
  runtimeMode?: string;
  model?: AgentModel;
  workspace?: unknown;
}>;

const finishRule = [
  "## How to finish",
  "You are one agent of an Orchestra run, started as a subagent. A program reads your final reply, so end with one JSON object and nothing after it: no closing remarks and no code fence.",
  "Do not start subagents of your own, and do not ask what to do next.",
  "The JSON must have this structure:",
].join("\n\n");

export function fieldsOf(pending: Pending): Fields {
  const token = pending.options.thread as Token | undefined;
  return token === undefined ? pending.options : { ...token, ...pending.options };
}

export function targetOf(pending: Pending): Target | undefined {
  const model = fieldsOf(pending).model as AgentModel | undefined;
  if (!model) return undefined;
  const options = Object.fromEntries((model.options ?? []).map((item) => [item.id, item.value]));
  return {
    providerInstanceId: model.instanceId,
    model: model.model,
    ...(Object.keys(options).length > 0 ? { options } : {}),
  };
}

export function tokenOf(pending: Pending, id: string): Token {
  const fields = fieldsOf(pending);
  return {
    id,
    ...(typeof fields.title === "string" ? { title: fields.title } : {}),
    ...(typeof fields.runtimeMode === "string" ? { runtimeMode: fields.runtimeMode } : {}),
    ...(fields.model ? { model: fields.model as AgentModel } : {}),
    ...(fields.workspace === undefined ? {} : { workspace: fields.workspace }),
  };
}

function taskText(pending: Pending) {
  const earlier = (pending.options.thread as Token | undefined)?.id;
  const note = earlier
    ? "\n\nAn earlier pass of this role ran in thread " +
      earlier +
      ". You have no memory of it: everything you need is in this file and in the project."
    : "";
  const shape = describeShape(pending.options.returns as Shape);
  return String(pending.options.brief) + note + "\n\n" + finishRule + "\n\n" + shape + "\n";
}

type Named = Readonly<{ id: string; name?: string }>;

function agentTitle(journal: Journal, step: string, given: string) {
  const stored = journal.entries.find((entry) => entry.name === "library")?.value;
  if (typeof stored !== "string" || !stored) return given;
  const { document } = JSON.parse(stored) as Readonly<{
    document: Readonly<{ roles: readonly Named[]; nodes: readonly Named[] }>;
  }>;
  const role = document.roles.find((item) => item.id === given.split(" · ")[0]);
  const node = document.nodes
    .map((item) => item.id)
    .sort((left, right) => right.length - left.length)
    .find((id) => step.startsWith("n-" + id + "-"));
  return role?.name && node ? role.name + " · " + node : given;
}

export function delegate(journal: Journal, pending: Pending, ports: ConductPorts): Delegate {
  const fields = fieldsOf(pending);
  const file = ports.writeTask(journal.ticket, pending.name, taskText(pending));
  const target = targetOf(pending);
  return {
    do: "delegate",
    step: pending.name,
    title: agentTitle(journal, pending.name, String(fields.title ?? pending.name)),
    task:
      "Read the file " +
      file +
      " completely and follow it. It is your whole task. End with the JSON object it asks for.",
    ...(target ? { target } : {}),
    ...(typeof fields.runtimeMode === "string" ? { runtimeMode: fields.runtimeMode } : {}),
    ...(fields.workspace === undefined ? {} : { isolation: "worktree" as const }),
  };
}

export function question(pending: Pending): Ask {
  const data = (pending.options.data ?? {}) as Readonly<{
    body?: unknown;
    openQuestions?: readonly string[];
  }>;
  return {
    do: "ask",
    step: pending.name,
    title: String(pending.options.title ?? pending.name),
    body: typeof data.body === "string" ? data.body : "",
    choices: (pending.options.choices ?? []) as readonly Choice[],
    ...(data.openQuestions?.length ? { questions: data.openQuestions } : {}),
  };
}
