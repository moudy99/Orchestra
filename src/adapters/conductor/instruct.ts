import type { AgentModel, Fields } from "../t3/runtime.ts";
import { digest } from "../t3/kinds/common.ts";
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

function optionValue(value: string) {
  if (value === "true") return true;
  return value === "false" ? false : value;
}

export function targetOf(pending: Pending): Target | undefined {
  const model = fieldsOf(pending).model as AgentModel | undefined;
  if (!model) return undefined;
  const options = Object.fromEntries(
    (model.options ?? []).map((item) => [item.id, optionValue(item.value)]),
  );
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
    ? "\n\nUse the prior handoff above. Check only new facts, gaps or changed files."
    : "";
  const shape = describeShape(pending.options.returns as Shape);
  return String(pending.options.brief) + note + "\n\n" + finishRule + "\n\n" + shape + "\n";
}

type Named = Readonly<{ id: string; name?: string }>;

export type Cast = Readonly<{ title: string; role?: string; node?: string; model?: AgentModel }>;

export function castOf(journal: Journal, pending: Pending): Cast {
  const fields = fieldsOf(pending);
  const given = String(fields.title ?? pending.name);
  const model = fields.model ? { model: fields.model as AgentModel } : {};
  const stored = journal.entries.find((entry) => entry.name === "library")?.value;
  if (typeof stored !== "string" || !stored) return { title: given, ...model };
  const { document } = JSON.parse(stored) as Readonly<{
    document: Readonly<{ roles: readonly Named[]; nodes: readonly Named[] }>;
  }>;
  const role = document.roles.find((item) => item.id === given.split(" · ")[0]);
  const node = document.nodes
    .map((item) => item.id)
    .sort((left, right) => right.length - left.length)
    .find((id) => pending.name.startsWith("n-" + id + "-"));
  if (!role?.name || !node) return { title: given, ...model };
  return { title: role.name + " · " + node, role: role.id, node, ...model };
}

export function delegate(journal: Journal, pending: Pending, ports: ConductPorts): Delegate {
  const fields = fieldsOf(pending);
  const issued = journal.issued[pending.name];
  const task =
    issued?.task ??
    "Read the file " +
      ports.writeTask(journal.ticket, pending.name, taskText(pending)) +
      " completely and follow it. It is your whole task. End with the JSON object it asks for.";
  const target = targetOf(pending);
  const request = [journal.ticket, pending.name];
  if (issued?.interrupted) request.push("resume", issued.interruptedRun ?? issued.child ?? "");
  return {
    do: "delegate",
    clientRequestId: "orchestra-" + digest(request.join("/")).slice(0, 32),
    ...(issued?.child ? { thread: issued.child } : {}),
    ...(issued?.interrupted ? { interrupted: true } : {}),
    step: pending.name,
    title: issued?.title ?? castOf(journal, pending).title,
    task,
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
