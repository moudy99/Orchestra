import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDesignerCall,
  modelChoices,
  parseDesignerCall,
  parseDesignerCommand,
} from "../extension/interface/orchestra/designer.ts";
import { shouldStart } from "../extension/interface/orchestra/logic.ts";

const models = ["codex/gpt-6.3", "claude/sonnet-5.5", "claude/opus-5.5"];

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
