export type DesignerCommand =
  | Readonly<{ action: "add"; text: string }>
  | Readonly<{ action: "edit"; id: string; text: string }>;

export type DesignerParsed =
  | Readonly<{ ok: true; command: DesignerCommand }>
  | Readonly<{ ok: false; reason: "no id" | "bad id" }>;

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

export const modelLimit = 40;
const idRule = /^[a-z][a-z0-9-]{0,63}$/;
const callLine =
  /^orchestra-design v1 · action (add|edit)(?: · orchestration (\S+)@(\d+))? · thread (\S+) · library (\S+)$/;

const addCommand = /^\/add-orch(?:\s+([\s\S]*))?$/;
const editCommand = /^\/edit-orch(?:\s+(\S+)(?:\s+([\s\S]*))?)?$/;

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

export function parseDesignerCommand(prompt: string): DesignerParsed | null {
  const trimmed = prompt.trim();
  const add = addCommand.exec(trimmed);
  if (add) return { ok: true, command: { action: "add", text: (add[1] ?? "").trim() } };
  const edit = editCommand.exec(trimmed);
  if (!edit) return null;
  const id = edit[1];
  if (id === undefined) return { ok: false, reason: "no id" };
  if (!idRule.test(id)) return { ok: false, reason: "bad id" };
  return { ok: true, command: { action: "edit", id, text: (edit[2] ?? "").trim() } };
}

export function modelChoices(models: readonly string[]) {
  return models.filter((model) => model.includes("/")).slice(0, modelLimit);
}

export function buildDesignerCall(input: {
  command: DesignerCommand;
  name: string;
  revision: number;
  thread: string;
  library: string;
  models: readonly string[];
  entry: string;
}) {
  const edit = input.command.action === "edit";
  const title = edit
    ? '🎼 Orchestra designer · Edit "' + input.name + '"'
    : "🎼 Orchestra designer · New orchestration";
  const text =
    input.command.text === ""
      ? "No description yet."
      : input.command.text.replace(/^---$/gm, "- - -");
  const target =
    input.command.action === "edit"
      ? " · orchestration " + input.command.id + "@" + input.revision
      : "";
  const line =
    "orchestra-design v1 · action " +
    input.command.action +
    target +
    " · thread " +
    input.thread +
    " · library " +
    input.library;
  const models = modelChoices(input.models);
  return [
    title,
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
  if (action === "edit" && parsed[2] === undefined)
    return { ok: false, reason: "edit without an id" };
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

export type DesignerSend = Readonly<{ action: "send" | "cancel"; text: string }>;

/** The rule the composer runs before a normal send: a designer command becomes a designer call. */
export function designerSend(
  prompt: string,
  input: {
    orchestration: (id: string) => Readonly<{ name: string; revision: number }> | null;
    thread: string;
    library: string;
    models: readonly string[];
    entry: string;
  },
): DesignerSend | null {
  const parsed = parseDesignerCommand(prompt);
  if (parsed === null) return null;
  const unknown = "No orchestration with that id. Pick one from the list.";
  if (!parsed.ok) return { action: "cancel", text: unknown };
  const command = parsed.command;
  const target = command.action === "edit" ? input.orchestration(command.id) : null;
  if (command.action === "edit" && target === null) return { action: "cancel", text: unknown };
  const call = buildDesignerCall({
    command,
    name: target?.name ?? "",
    revision: target?.revision ?? 0,
    thread: input.thread,
    library: input.library,
    models: input.models,
    entry: input.entry,
  });
  return { action: "send", text: call };
}
