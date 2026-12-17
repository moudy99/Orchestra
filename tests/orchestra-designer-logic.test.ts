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
    assert.notEqual(parseDesignerCommand("/" + command.name + " quick-fix x"), null);
});

test("a command takes the text after it and nothing else", () => {
  assert.deepEqual(parseDesignerCommand("/add-orch"), { action: "add", text: "" });
  assert.deepEqual(parseDesignerCommand("  /add-orch  a coder and a reviewer  "), {
    action: "add",
    text: "a coder and a reviewer",
  });
  assert.deepEqual(parseDesignerCommand("/edit-orch"), { action: "edit", text: "" });
  assert.deepEqual(parseDesignerCommand("/edit-orch quick-fix change the model"), {
    action: "edit",
    text: "quick-fix change the model",
  });
});

test("every other slash command is left alone", () => {
  for (const prompt of ["/model gpt", "/side", "/btw later", "add-orch", "/add-orchestra x"])
    assert.equal(parseDesignerCommand(prompt), null);
});

test("a designer call round-trips for add and for edit", () => {
  const add = buildDesignerCall({
    command: { action: "add", text: "a coder and a reviewer" },
    target: null,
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
    command: { action: "edit", text: "" },
    target: { id: "quick-fix", name: "Quick fix", revision: 4 },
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

test("every ready model T3 Code offers is listed, up to five hundred", () => {
  const many = Array.from({ length: 505 }, (_, index) => "instance-" + index + "/model-" + index);
  assert.deepEqual(modelChoices(["no-slash", ...many]).length, 500);
  assert.ok(modelChoices(many).includes("instance-41/model-41"));
  const call = buildDesignerCall({
    command: { action: "add", text: "" },
    target: null,
    thread: "t",
    library: "l",
    models: many,
    entry: "e",
  });
  const parsed = parseDesignerCall(call);
  assert.equal(parsed.ok && parsed.call.models.length, 500);
  const empty = buildDesignerCall({
    command: { action: "add", text: "" },
    target: null,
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
    target: null,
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
    assert.equal(shouldStart({ enabled: true, live: false, prompt }), false);
});

const known = new Map([["quick-fix", { id: "quick-fix", name: "Quick fix", revision: 4 }]]);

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
  const parsedAdd = parseDesignerCall(send("/add-orch a coder and a reviewer") ?? "");
  assert.equal(parsedAdd.ok && parsedAdd.call.action, "add");
  assert.equal(parsedAdd.ok && parsedAdd.call.id, null);

  const edit = send("/edit-orch quick-fix use a cheaper reviewer") ?? "";
  assert.match(edit, /^🎼 Orchestra designer · Edit "Quick fix"\nuse a cheaper reviewer\n/);
  const parsedEdit = parseDesignerCall(edit);
  assert.equal(parsedEdit.ok && parsedEdit.call.id, "quick-fix");
  assert.equal(parsedEdit.ok && parsedEdit.call.revision, 4);
});

test("an edit that names no known orchestration asks the designer to list them", () => {
  const bare = send("/edit-orch") ?? "";
  assert.match(bare, /^🎼 Orchestra designer · Edit an orchestration\nNo description yet\.\n/);
  const parsedBare = parseDesignerCall(bare);
  assert.deepEqual(
    parsedBare.ok && [parsedBare.call.action, parsedBare.call.id, parsedBare.call.revision],
    ["edit", null, null],
  );
  for (const prompt of ["/edit-orch missing-thing change it", "/edit-orch Change the reviewer"]) {
    const call = send(prompt) ?? "";
    const parsed = parseDesignerCall(call);
    assert.equal(parsed.ok && parsed.call.id, null, prompt);
    assert.equal(call.split("\n")[1], prompt.slice("/edit-orch ".length), "the whole text is kept");
  }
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
    live: false,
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

test("a command followed by a new line still counts, and a marker line in the text cannot split the call", () => {
  assert.deepEqual(parseDesignerCommand("/add-orch\na coder\nand a reviewer"), {
    action: "add",
    text: "a coder\nand a reviewer",
  });
  const edit = parseDesignerCall(send("/edit-orch quick-fix\nuse opus") ?? "");
  assert.equal(edit.ok && edit.call.id, "quick-fix");
  assert.equal(parseDesignerCall(send("/add-orch first part\n---\nsecond part") ?? "").ok, true);
});
