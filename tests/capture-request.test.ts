import assert from "node:assert/strict";
import test from "node:test";
import { routeKey, type KeyInput } from "../src/adapters/t3/surface.ts";
import { readStart, startRun, type StartDeps } from "../src/application/start.ts";
import {
  clearAccepted,
  prepareSubmission,
  submitRequest,
  type ComposerDraft,
  type LiveScope,
  type Preflight,
  type SubmitDeps,
} from "../src/application/submit.ts";
import { runStore } from "./support/run-store.ts";
import { hash } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };
const D = "sha256:" + "d".repeat(64);
const selected = { threadId: "T1", workflowId: "full-team", revision: 1, consentRef: "grant-1" };
const draft: ComposerDraft = {
  generation: 3,
  text: "Add login",
  attachments: [{ id: "doc", digest: D }],
};

function fixture(preflight: () => Promise<Preflight> = async () => ({ ok: true })) {
  const store = runStore();
  let requests = 0;
  let runs = 0;
  let lose = 0;
  let live: LiveScope = { projectId: "P", threadId: "T1", workflowId: "full-team", revision: 1 };
  const startDeps: StartDeps = {
    transact: store.transact,
    workflow: (_p, workflowId, revision) =>
      workflowId === "full-team" && revision === 1
        ? { workflowId, revision, digest: D, definition: { steps: ["interview"] } }
        : undefined,
    head: () => "H0",
    verified: (_p, ref) => ref.id === "doc" && ref.digest === D,
    newRunId: () => "run-" + ++runs,
  };
  const deps: SubmitDeps = {
    newRequestId: () => "req-" + ++requests,
    head: () => "H0",
    scope: () => live,
    preflight,
    digest: (submission) => hash(JSON.stringify(submission)),
    start: async (c, command, digest) => {
      const started = await startRun(startDeps, c, command, digest);
      if (lose > 0) {
        lose--;
        throw new Error("response lost");
      }
      return started;
    },
    lookup: (c, requestId) => readStart(startDeps, c, requestId),
  };
  return {
    store,
    deps,
    startDeps,
    loseNext: (n: number) => void (lose = n),
    move: (scope: LiveScope) => void (live = scope),
  };
}

function key(overrides: Partial<KeyInput> = {}): KeyInput {
  return { key: "Enter", shiftKey: false, isComposing: false, repeat: false, ...overrides };
}

test("US7: two sends during a lost response start one run and clear only the sent draft", async () => {
  const f = fixture();
  assert.equal(routeKey(key(), { ready: true, pending: false }), "claim");
  const submission = prepareSubmission(f.deps, ctx, selected, draft);
  assert.equal(routeKey(key(), { ready: true, pending: true }), "hold");
  f.loseNext(1);
  const [lost, retried] = await Promise.all([
    submitRequest(f.deps, ctx, submission),
    submitRequest(f.deps, ctx, submission),
  ]);
  assert.equal(lost.status, "accepted");
  assert.deepEqual(retried, lost);
  assert.equal(f.store.state().runs.length, 1);
  assert.equal(f.store.state().intents.length, 1);

  const typed = { ...draft, generation: 4, text: "Add login and logout" };
  assert.deepEqual(clearAccepted(typed, submission, lost), typed);
  assert.deepEqual(clearAccepted(draft, submission, lost), {
    generation: 4,
    text: "",
    attachments: [],
  });
  const changed = await submitRequest(f.deps, ctx, { ...submission, text: "Changed" });
  assert.deepEqual(changed, { status: "refused", requestId: "req-1", reason: "key-conflict" });
  const second = await submitRequest(f.deps, ctx, prepareSubmission(f.deps, ctx, selected, draft));
  assert.ok(second.status === "accepted" && lost.status === "accepted");
  assert.notEqual(second.runId, lost.runId);
});

for (const round of [1, 2]) {
  test(
    "US8 round " + round + ": a stale confirmation starts nothing and keeps the draft",
    async () => {
      let release = (_value: Preflight): void => undefined;
      const held = fixture(() => new Promise<Preflight>((resolve) => (release = resolve)));
      const submission = prepareSubmission(held.deps, ctx, selected, draft);
      const pending = submitRequest(held.deps, ctx, submission);
      held.move({ projectId: "P", threadId: "T2", workflowId: "full-team", revision: 1 });
      release({ ok: true });
      const switched = await pending;
      assert.deepEqual(switched, {
        status: "refused",
        requestId: "req-1",
        reason: "context-changed",
      });

      const missing = fixture(async () => ({ ok: false, reason: "model-unavailable" }));
      const unavailable = await submitRequest(
        missing.deps,
        ctx,
        prepareSubmission(missing.deps, ctx, selected, draft),
      );
      assert.equal(unavailable.status === "refused" && unavailable.reason, "model-unavailable");
      const elsewhere = await submitRequest(
        held.deps,
        { projectId: "Q", actorId: "U" },
        submission,
      );
      assert.equal(elsewhere.status === "refused" && elsewhere.reason, "wrong-project");

      for (const [fixtureState, outcome] of [
        [held, switched],
        [missing, unavailable],
      ] as const) {
        assert.equal(fixtureState.store.state().runs.length, 0);
        assert.deepEqual(clearAccepted(draft, submission, outcome), draft);
      }
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US9 " + round + ": composition and newline keys never submit", async () => {
    const f = fixture();
    let pending = false;
    let claims = 0;
    let chat = 0;
    const press = (input: KeyInput) => {
      const route = routeKey(input, { ready: true, pending });
      if (route === "claim") {
        claims++;
        pending = true;
      }
      if (route === "host") chat++;
      return route;
    };
    assert.equal(press(key({ isComposing: true })), "host");
    assert.equal(press(key({ shiftKey: true })), "host");
    assert.equal(press(key({ repeat: true })), "hold");
    assert.equal(press(key()), "claim");
    const submission = prepareSubmission(f.deps, ctx, selected, draft);
    assert.equal(press(key()), "hold");
    assert.equal(press(key({ repeat: true })), "hold");
    const edited = { ...draft, generation: 5, text: "Add login\nwith SSO" };
    const outcome = await submitRequest(f.deps, ctx, submission);
    pending = false;
    assert.deepEqual([claims, chat, f.store.state().runs.length], [1, 2, 1]);
    assert.deepEqual(clearAccepted(edited, submission, outcome), edited);
    assert.equal(routeKey(key(), { ready: false, pending: false }), "host");
  });
}

test("SC-010: an accepted start reopens by receipt and stays in its project", async () => {
  const f = fixture();
  const submission = prepareSubmission(f.deps, ctx, selected, draft);
  const accepted = await submitRequest(f.deps, ctx, submission);
  assert.equal(accepted.status, "accepted");
  await submitRequest(f.deps, ctx, prepareSubmission(f.deps, ctx, selected, draft));
  const reopened = await readStart(f.startDeps, ctx, submission.requestId);
  assert.deepEqual(
    [reopened.status, "runId" in reopened && reopened.runId],
    ["found", accepted.status === "accepted" && accepted.runId],
  );
  const other = await readStart(
    f.startDeps,
    { projectId: "Q", actorId: "U" },
    submission.requestId,
  );
  assert.equal(other.status, "not-found");
  assert.ok(!JSON.stringify(reopened).includes("Add login"));
  const missing = fixture(async () => ({ ok: false, reason: "model-unavailable" }));
  const again = prepareSubmission(missing.deps, ctx, selected, draft);
  assert.deepEqual(
    await submitRequest(missing.deps, ctx, again),
    await submitRequest(missing.deps, ctx, again),
  );
});
