import type { Answer, Flow, Runtime } from "./runtime.ts";

export const saveWorkflowName = "orchestra-save";

type Binding = Readonly<{ instanceId: string; model: string }> | null;
type Agent = Readonly<{
  role: string;
  name: string;
  permission: string;
  model: Binding;
  fallbacks?: readonly Binding[];
}>;
type Step = Readonly<{
  node: string;
  kind: string;
  agents: readonly string[];
  overrides?: readonly Readonly<{ role: string; model: Binding }>[];
  outcomes?: readonly string[];
}>;
export type SaveReview =
  | Readonly<{
      ok: true;
      proposal: Readonly<{
        id: string;
        name: string;
        parent: number | null;
        thread: string | null;
      }>;
      summary: Readonly<{
        approval: string;
        agents: readonly Agent[];
        route: readonly Step[];
        limits?: Readonly<Record<string, number>>;
      }>;
    }>
  | Readonly<{ ok: false; reason: string }>;
export type Saved = Readonly<{ code: number; body: unknown }>;
export type Shown = Readonly<{ id: string; name: string; parent: number | null }>;
export type SaveHost = Readonly<{
  review: (attempt: string, proposal: string) => SaveReview;
  save: (attempt: string, proposal: string, shown: Shown) => Promise<Saved>;
}>;
type SavePayload = Readonly<{ attempt: string; proposal: string }>;
type SaveRuntime = Runtime &
  Readonly<{ Effect: Runtime["Effect"] & { promise: (thunk: () => Promise<unknown>) => unknown } }>;

export function plain(text: string) {
  return text.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/[\\`*_[\]<>|#~]/g, "\\$&");
}

function bindingText(binding: Binding) {
  return binding === null ? "no model" : plain(binding.instanceId + "/" + binding.model);
}

function agentRow(agent: Agent) {
  const fallbacks = (agent.fallbacks ?? []).map(bindingText).join(", ");
  return (
    "| " +
    plain(agent.name) +
    " | " +
    plain(agent.permission) +
    " | " +
    bindingText(agent.model) +
    " | " +
    (fallbacks || "none") +
    " |"
  );
}

function stepLine(step: Step) {
  const overrides = (step.overrides ?? []).map(
    (o) => plain(o.role) + " uses " + bindingText(o.model),
  );
  const ways = (step.outcomes ?? []).map((way) => plain(way.replace(">", " → ")));
  const extra = [...overrides, ...ways];
  return (
    "- " +
    plain(step.node) +
    " (" +
    plain(step.kind) +
    ")" +
    (extra.length ? ": " + extra.join("; ") : "")
  );
}

function heading(proposal: Extract<SaveReview, { ok: true }>["proposal"]) {
  const named = "**" + plain(proposal.name) + "** (" + plain(proposal.id) + ")";
  return proposal.parent === null
    ? "New orchestration " + named
    : "Revision " + (proposal.parent + 1) + " of " + named;
}

export function saveBody(review: Extract<SaveReview, { ok: true }>) {
  const { proposal, summary } = review;
  const writers = summary.agents.filter((agent) => agent.permission === "edit-and-commit");
  const limits = Object.entries(summary.limits ?? {}).map(
    ([key, value]) => plain(key) + " " + value,
  );
  return [
    heading(proposal),
    "",
    "Approval: " + plain(summary.approval),
    "Agents that can change code: " +
      (writers.length === 0 ? "none" : writers.map((a) => plain(a.name)).join(", ")),
    "",
    "| Agent | Permission | Model | Fallbacks |",
    "| --- | --- | --- | --- |",
    ...summary.agents.map(agentRow),
    "",
    "Route:",
    ...summary.route.map(stepLine),
    "",
    "Limits: " + (limits.length ? limits.join(", ") : "none"),
  ].join("\n");
}

function refusal(body: unknown) {
  const { reason, message } = (body ?? {}) as { reason?: unknown; message?: unknown };
  return typeof message === "string" ? message : String(reason ?? "refused");
}

export function defineSave(rt: SaveRuntime, host: SaveHost) {
  const run = function* (payload: SavePayload): Flow<unknown> {
    const { attempt, proposal } = payload;
    const reviewed = JSON.parse(
      String(
        yield* rt.T3.step(
          "review",
          { returns: rt.Schema.String },
          rt.Effect.sync(() => JSON.stringify(host.review(attempt, proposal))),
        ),
      ),
    ) as SaveReview;
    if (!reviewed.ok) return yield* rt.T3.stop(reviewed.reason);
    const shown = reviewed.proposal;
    yield* rt.T3.title("Orchestra · Save " + shown.name);
    if (rt.T3.tags) yield* rt.T3.tags(["orchestra-save", "save:" + shown.id]);
    if (rt.T3.subject && shown.thread) yield* rt.T3.subject({ threadId: shown.thread });
    const answer = yield* rt.T3.ask("save-" + attempt, {
      kind: "save",
      title: 'Save the orchestration "' + shown.name + '"?',
      choices: [
        { value: "save", description: "Save it to the Orchestra library" },
        { value: "discard", description: "Don't save it" },
      ],
      data: { body: saveBody(reviewed) },
    });
    if (rt.Option.isNone(answer)) return yield* rt.T3.stop("Not saved: nobody answered.");
    if ((answer as Answer).value.choice !== "save") return yield* rt.T3.stop("Not saved.");
    if (!(answer as Answer).value.answeredBySession)
      return yield* rt.T3.stop("Only a person in the T3 Code app can save an orchestration.");
    const target = { id: shown.id, name: shown.name, parent: shown.parent };
    const saved = JSON.parse(
      String(
        yield* rt.T3.step(
          "save",
          { returns: rt.Schema.String },
          rt.Effect.promise(() => host.save(attempt, proposal, target).then(JSON.stringify)),
        ),
      ),
    ) as Saved;
    if (saved.code !== 0) return yield* rt.T3.stop("Not saved: " + refusal(saved.body));
    return saved.body;
  };
  return rt.T3.workflow(
    saveWorkflowName,
    {
      version: 1,
      payload: rt.Schema.Struct({ attempt: rt.Schema.String, proposal: rt.Schema.String }),
      asks: { save: "Save orchestration" },
    },
    rt.Effect.fn(run as unknown as Parameters<Runtime["Effect"]["fn"]>[0]),
  );
}
