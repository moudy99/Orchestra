import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDesignerCall,
  designerSend,
  modelChoices,
  parseDesignerCall,
  parseDesignerCommand,
  withOrchestraCommands,
} from "../extension/interface/orchestra/designer.ts";
import {
  orchestraBeforeSend,
  shouldStart,
  type SendContext,
} from "../extension/interface/orchestra/logic.ts";

const models = ["codex/gpt-6.3", "claude/sonnet-5.5", "claude/opus-5.5"];

test("the slash menu lists both designer commands first, once, and keeps the provider's own", () => {
  const provider = [{ name: "compact", description: "Compact" }, { name: "edit-orch" }];
  const all = withOrchestraCommands(provider);
  assert.deepEqual(
    all.map((command) => command.name),
    ["add-orch", "compact", "edit-orch"],
  );
  assert.equal(all[2], provider[1]);
  assert.equal(withOrchestraCommands(provider), all);
  const none: readonly { name: string }[] = [];
  assert.deepEqual(
    withOrchestraCommands(none).map((command) => command.name),
    ["add-orch", "edit-orch"],
  );
  for (const command of withOrchestraCommands(none))
    assert.deepEqual(parseDesignerCommand("/" + command.name + " quick-fix x")?.ok, true);
});

test("the add command takes the text after it and nothing else", () => {
  assert.deepEqual(parseDesignerCommand("/add-orch"), {
    ok: true,
    command: { action: "add", text: "" },
  });
  assert.deepEqual(parseDesignerCommand("  /add-orch  a coder and a reviewer  "), {
    ok: true,
    command: { action: "add", text: "a coder and a reviewer" },
  });
});

test("the edit command needs a valid id and keeps the rest as text", () => {
  assert.deepEqual(parseDesignerCommand("/edit-orch quick-fix change the model"), {
    ok: true,
    command: { action: "edit", id: "quick-fix", text: "change the model" },
  });
  assert.deepEqual(parseDesignerCommand("/edit-orch"), { ok: false, reason: "no id" });
  assert.deepEqual(parseDesignerCommand("/edit-orch Quick_Fix text"), {
    ok: false,
    reason: "bad id",
  });
});

test("every other slash command is left alone", () => {
  for (const prompt of ["/model gpt", "/side", "/btw later", "add-orch", "/add-orchestra x"])
    assert.equal(parseDesignerCommand(prompt), null);
});

test("a designer call round-trips for add and for edit", () => {
  const add = buildDesignerCall({
    command: { action: "add", text: "a coder and a reviewer" },
    name: "",
    revision: 0,
    thread: "thread-1",
    library: "2026-12-15T09:00:00.000Z",
    models,
    entry: "C:\\Orchestra\\designer.md",
  });
  const parsedAdd = parseDesignerCall(add);
  assert.equal(parsedAdd.ok, true);
  assert.deepEqual(parsedAdd.ok ? parsedAdd.call : null, {
    action: "add",
    id: null,
    revision: null,
    thread: "thread-1",
    library: "2026-12-15T09:00:00.000Z",
    models,
    entry: "C:\\Orchestra\\designer.md",
  });

  const edit = buildDesignerCall({
    command: { action: "edit", id: "quick-fix", text: "" },
    name: "Quick fix",
    revision: 4,
    thread: "thread-2",
    library: "2026-12-15T09:00:00.000Z",
    models,
    entry: "/opt/orchestra/designer.md",
  });
  assert.match(edit, /^🎼 Orchestra designer · Edit "Quick fix"$/m);
  assert.match(edit, /^No description yet\.$/m);
  const parsedEdit = parseDesignerCall(edit);
  assert.equal(parsedEdit.ok, true);
  assert.deepEqual(parsedEdit.ok ? parsedEdit.call.id : null, "quick-fix");
  assert.deepEqual(parsedEdit.ok ? parsedEdit.call.revision : null, 4);
});

test("only ready models are listed, at most forty", () => {
  const many = Array.from({ length: 45 }, (_, index) => "instance-" + index + "/model-" + index);
  assert.deepEqual(modelChoices(["no-slash", ...many]).length, 40);
  const call = buildDesignerCall({
    command: { action: "add", text: "" },
    name: "",
    revision: 0,
    thread: "t",
    library: "l",
    models: many,
    entry: "e",
  });
  const parsed = parseDesignerCall(call);
  assert.equal(parsed.ok && parsed.call.models.length, 40);
  const empty = buildDesignerCall({
    command: { action: "add", text: "" },
    name: "",
    revision: 0,
    thread: "t",
    library: "l",
    models: [],
    entry: "e",
  });
  assert.match(empty, /^Available models: none reported$/m);
  assert.deepEqual(parseDesignerCall(empty).ok && parseDesignerCall(empty), {
    ok: true,
    call: {
      action: "add",
      id: null,
      revision: null,
      thread: "t",
      library: "l",
      models: [],
      entry: "e",
    },
  });
});

test("a damaged call is refused rather than half-read", () => {
  const call = buildDesignerCall({
    command: { action: "add", text: "x" },
    name: "",
    revision: 0,
    thread: "t",
    library: "l",
    models,
    entry: "e",
  });
  assert.equal(parseDesignerCall(call.replace("action add", "action remove")).ok, false);
  assert.equal(parseDesignerCall(call.replace("Available models:", "Models:")).ok, false);
  assert.equal(parseDesignerCall("hello").ok, false);
});

test("a designer command never starts a run, even with Orchestra on", () => {
  for (const prompt of ["/add-orch a coder", "/edit-orch quick-fix change it"])
    assert.equal(
      shouldStart({ enabled: true, routeKind: "draft", latestUserMessageAt: null, prompt }),
      false,
    );
});

const known = new Map([["quick-fix", { name: "Quick fix", revision: 4 }]]);

function send(prompt: string) {
  return designerSend(prompt, {
    orchestration: (id) => known.get(id) ?? null,
    thread: "thread-1",
    library: "2026-12-15T09:00:00.000Z",
    models,
    entry: "designer.md",
  });
}

test("a normal prompt is left to the composer", () => {
  assert.equal(send("fix the login bug"), null);
  assert.equal(send("/model gpt"), null);
});

test("a designer command becomes a call the agent can read back", () => {
  const add = send("/add-orch a coder and a reviewer");
  assert.equal(add?.action, "send");
  const parsedAdd = parseDesignerCall(add?.text ?? "");
  assert.equal(parsedAdd.ok && parsedAdd.call.action, "add");
  assert.equal(parsedAdd.ok && parsedAdd.call.id, null);

  const edit = send("/edit-orch quick-fix use a cheaper reviewer");
  assert.equal(edit?.action, "send");
  const parsedEdit = parseDesignerCall(edit?.text ?? "");
  assert.equal(parsedEdit.ok && parsedEdit.call.id, "quick-fix");
  assert.equal(parsedEdit.ok && parsedEdit.call.revision, 4);
});

test("an id that names nothing cancels with one fixed sentence", () => {
  const sentence = "No orchestration with that id. Pick one from the list.";
  assert.deepEqual(send("/edit-orch missing-thing change it"), {
    action: "cancel",
    text: sentence,
  });
  assert.deepEqual(send("/edit-orch Bad_Id change it"), { action: "cancel", text: sentence });
  assert.deepEqual(send("/edit-orch"), { action: "cancel", text: sentence });
});

function context(prompt: string, overrides: Partial<SendContext> = {}) {
  const replaced: string[] = [];
  const stored: unknown[] = [];
  const base: SendContext = {
    enabled: true,
    promptRef: { current: prompt },
    applyPromptReplacementStable: (start, end, text) => {
      replaced.push(prompt.slice(0, start) + text + prompt.slice(end));
    },
    environmentId: "env-1",
    activeThreadId: "thread-1",
    activeThread: null,
    routeKind: "draft",
    draftId: "draft-1",
    gitCwd: null,
    snapshot: {
      schema: 1,
      orchestrations: [
        {
          id: "quick-fix",
          name: "Quick fix",
          revision: 4,
          archived: false,
          damaged: false,
          starter: false,
          approval: "always",
          agents: [],
          route: [],
        },
      ],
    },
    defaultId: "quick-fix",
    threadEntry: null,
    entry: "call.md",
    now: new Date("2026-12-15T09:00:00.000Z"),
    random: () => 0,
    store: (entry) => stored.push(entry),
    ...overrides,
  };
  return { base, replaced, stored };
}

test("the send rule runs the designer first and starts no run", () => {
  const hooked = context("/add-orch a coder", {
    designer: (prompt) =>
      designerSend(prompt, {
        orchestration: (id) => known.get(id) ?? null,
        thread: "thread-1",
        library: "2026-12-15T09:00:00.000Z",
        models,
        entry: "designer.md",
      }),
  });
  assert.equal(orchestraBeforeSend(hooked.base), "send");
  assert.equal(hooked.stored.length, 0, "a designer call never stores a thread entry");
  assert.match(hooked.replaced[0] ?? "", /^🎼 Orchestra designer · New orchestration$/m);
});

test("a normal prompt still goes through the run rule when the designer declines", () => {
  const plain = context("fix the login bug", {
    designer: (prompt) =>
      designerSend(prompt, {
        orchestration: () => null,
        thread: "thread-1",
        library: "l",
        models,
        entry: "designer.md",
      }),
  });
  assert.equal(orchestraBeforeSend(plain.base), "send");
  assert.equal(plain.stored.length, 1, "an ordinary first send still starts a run");
  assert.match(plain.replaced[0] ?? "", /^🎼 Orchestra · Quick fix$/m);
});

test("a refused designer command cancels and keeps what the person typed", () => {
  const refused = context("/edit-orch missing change it", {
    designer: (prompt) =>
      designerSend(prompt, {
        orchestration: () => null,
        thread: "thread-1",
        library: "l",
        models,
        entry: "designer.md",
      }),
  });
  assert.equal(orchestraBeforeSend(refused.base), "cancel");
  assert.deepEqual(refused.replaced, []);
  assert.equal(refused.stored.length, 0);
});

test("a command followed by a new line still counts, and a marker line in the text cannot split the call", () => {
  assert.deepEqual(parseDesignerCommand("/add-orch\na coder\nand a reviewer"), {
    ok: true,
    command: { action: "add", text: "a coder\nand a reviewer" },
  });
  assert.deepEqual(parseDesignerCommand("/edit-orch quick-fix\nuse opus"), {
    ok: true,
    command: { action: "edit", id: "quick-fix", text: "use opus" },
  });
  const sent = send("/add-orch first part\n---\nsecond part");
  assert.equal(sent?.action, "send");
  assert.equal(parseDesignerCall(sent?.text ?? "").ok, true);
});
