export type DesignerCommand = Readonly<{ action: "add" | "edit"; text: string }>;

export type DesignerTarget = Readonly<{ id: string; name: string; revision: number }>;

export type DesignerCall = Readonly<{
  action: "add" | "edit";
  id: string | null;
  revision: number | null;
  thread: string;
  library: string;
  models: readonly string[];
  entry: string;
}>;

export type DesignerCallParsed =
  Readonly<{ ok: true; call: DesignerCall }> | Readonly<{ ok: false; reason: string }>;

export const modelLimit = 500;
const idRule = /^[a-z][a-z0-9-]{0,63}$/;
const callLine =
  /^orchestra-design v1 · action (add|edit)(?: · orchestration (\S+)@(\d+))? · thread (\S+) · library (\S+)$/;

const command = /^\/(add|edit)-orch(?:\s+([\s\S]*))?$/;

export const designerCommands: readonly Readonly<{ name: string; description: string }>[] = [
  { name: "add-orch", description: "Orchestra: design a new orchestration from your description" },
  {
    name: "edit-orch",
    description: "Orchestra: change an orchestration, by its id and what to change",
  },
];

const listed = new WeakMap<object, readonly unknown[]>();

export function withOrchestraCommands<Command extends Readonly<{ name: string }>>(
  commands: readonly Command[],
): readonly Command[] {
  const known = listed.get(commands);
  if (known !== undefined) return known as readonly Command[];
  const taken = new Set(commands.map((command) => command.name));
  const added = designerCommands.filter((command) => !taken.has(command.name));
  const all = [...(added as unknown as readonly Command[]), ...commands];
  listed.set(commands, all);
  return all;
}

export function parseDesignerCommand(prompt: string): DesignerCommand | null {
  const found = command.exec(prompt.trim());
  if (!found) return null;
  return { action: found[1] === "edit" ? "edit" : "add", text: (found[2] ?? "").trim() };
}

export function modelChoices(models: readonly string[]) {
  return models.filter((model) => model.includes("/")).slice(0, modelLimit);
}

function titleOf(action: "add" | "edit", target: DesignerTarget | null) {
  if (action === "add") return "🎼 Orchestra designer · New orchestration";
  return target === null
    ? "🎼 Orchestra designer · Edit an orchestration"
    : '🎼 Orchestra designer · Edit "' + target.name + '"';
}

export function buildDesignerCall(input: {
  command: DesignerCommand;
  target: DesignerTarget | null;
  thread: string;
  library: string;
  models: readonly string[];
  entry: string;
}) {
  const { command, target } = input;
  const text =
    command.text === "" ? "No description yet." : command.text.replace(/^---$/gm, "- - -");
  const named = target === null ? "" : " · orchestration " + target.id + "@" + target.revision;
  const line =
    "orchestra-design v1 · action " +
    command.action +
    named +
    " · thread " +
    input.thread +
    " · library " +
    input.library;
  const models = modelChoices(input.models);
  return [
    titleOf(command.action, target),
    text,
    "",
    "---",
    line,
    "Available models: " + (models.length === 0 ? "none reported" : models.join(", ")),
    "Before anything else, read and follow " + input.entry,
    "",
  ].join("\n");
}

export function parseDesignerCall(text: string): DesignerCallParsed {
  const lines = text.split("\n");
  const head = lines[0] ?? "";
  if (!head.startsWith("🎼 Orchestra designer · "))
    return { ok: false, reason: "not a designer call" };
  if (lines.filter((line) => line === "---").length !== 1)
    return { ok: false, reason: "expected one marker" };
  const index = lines.indexOf("---");
  const parsed = callLine.exec(lines[index + 1] ?? "");
  if (!parsed) return { ok: false, reason: "bad call line" };
  const action = parsed[1] === "edit" ? "edit" : "add";
  const modelsLine = lines[index + 2] ?? "";
  const entryLine = lines[index + 3] ?? "";
  if (!modelsLine.startsWith("Available models: ")) return { ok: false, reason: "no models line" };
  if (!entryLine.startsWith("Before anything else, read and follow "))
    return { ok: false, reason: "no entry line" };
  const listed = modelsLine.slice("Available models: ".length);
  const models =
    listed === "none reported"
      ? []
      : listed
          .split(", ")
          .filter((model) => model.includes("/"))
          .slice(0, modelLimit);
  return {
    ok: true,
    call: {
      action,
      id: parsed[2] ?? null,
      revision: parsed[3] === undefined ? null : Number(parsed[3]),
      thread: parsed[4] ?? "",
      library: parsed[5] ?? "",
      models,
      entry: entryLine.slice("Before anything else, read and follow ".length),
    },
  };
}

function editTarget(text: string, orchestration: (id: string) => DesignerTarget | null) {
  const [, word = "", rest = ""] = /^(\S+)\s*([\s\S]*)$/.exec(text) ?? [];
  const target = idRule.test(word) ? orchestration(word) : null;
  return target === null ? { target, text } : { target, text: rest };
}

export function designerSend(
  prompt: string,
  input: {
    orchestration: (id: string) => DesignerTarget | null;
    thread: string;
    library: string;
    models: readonly string[];
    entry: string;
  },
): string | null {
  const parsed = parseDesignerCommand(prompt);
  if (parsed === null) return null;
  const edit =
    parsed.action === "edit"
      ? editTarget(parsed.text, input.orchestration)
      : { target: null, text: parsed.text };
  return buildDesignerCall({
    command: { action: parsed.action, text: edit.text },
    target: edit.target,
    thread: input.thread,
    library: input.library,
    models: input.models,
    entry: input.entry,
  });
}
