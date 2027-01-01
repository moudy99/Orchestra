import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  activityOf,
  resumeTicket,
  followUp,
  orphanedTicket,
  threadLive,
  elapsed,
  parseRunIndex,
  parseRunCatalog,
  parseRunView,
  routeMarks,
  agentSince,
  agentRanModel,
  runStarting,
  runDetail,
  runRows,
  runWords,
  threadRun,
  usedModels,
  workingRoles,
  type RunEntry,
  type RunStep,
  type RunView,
} from "../extension/interface/orchestra/runs.ts";
import {
  agentLabel,
  archivePlan,
  buildCall,
  cannotConduct,
  runCommand,
  gone,
  initials,
  renamed,
  findOrchestration,
  flowOf,
  groupRuns,
  newTicket,
  orchestraAgentTitle,
  isOrchestraAgentCard,
  parseCall,
  sha256,
  shouldStart,
  snapshotSchema,
  stopPlan,
  withNames,
  defaultOrchestrationId,
} from "../extension/interface/orchestra/logic.ts";

const entry = "C:\\Orchestra\\versions\\2.0.0-dev.1\\conduct.md";

function call(request = "Add a health check endpoint.") {
  return buildCall({
    orchestration: "full-team",
    revision: 3,
    name: "Full team",
    thread: "thread-1",
    request,
    ticket: "orchestra-20260101-1200-abcd",
    entry,
  });
}

test("a built call parses back to what it was built from", () => {
  const text = call();
  const parsed = parseCall(text);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.call.request, "Add a health check endpoint.");
  assert.equal(parsed.call.ticket, "orchestra-20260101-1200-abcd");
  assert.equal(parsed.call.orchestration, "full-team");
  assert.equal(parsed.call.revision, 3);
  assert.equal(parsed.call.thread, "thread-1");
  assert.equal(parsed.call.requestSha256, sha256("Add a health check endpoint."));
});

test("a subagent is shown as an Orchestra agent by its task file or by its thread's run", () => {
  const prompt =
    "Read the file C:\\Users\\me\\AppData\\Local\\Orchestra\\data\\runs\\orchestra-20261217-1833-y6ai\\n-plan-1.md completely and follow it.";
  const agent = { type: "subagent", title: "Mina (Team Lead) · plan", prompt };
  assert.equal(orchestraAgentTitle(agent, false), "Mina (Team Lead) · plan");
  assert.equal(orchestraAgentTitle({ ...agent, prompt: "" }, false), null);
  const home =
    "Read the file /home/me/.orchestra/data/runs/orchestra-20261217-1833-y6ai/n-plan-1.md";
  assert.equal(orchestraAgentTitle({ ...agent, prompt: home }, false), "Mina (Team Lead) · plan");
  assert.equal(orchestraAgentTitle({ ...agent, prompt: "" }, true), "Mina (Team Lead) · plan");
  assert.equal(orchestraAgentTitle({ ...agent, title: "Explore the repo" }, true), null);
  assert.equal(orchestraAgentTitle({ ...agent, type: "dynamic_tool" }, true), null);
});

test("an Orchestra agent's card is kept in the thread, also when T3 dropped its prompt", () => {
  const prompt =
    "Read the file C:/Users/me/AppData/Local/Orchestra/data/runs/orchestra-20261217-1833-y6ai/n-plan-1.md completely and follow it.";
  const agent = { type: "subagent", title: "Mina (Team Lead) · plan", prompt };
  assert.equal(isOrchestraAgentCard(agent), true);
  assert.equal(isOrchestraAgentCard({ ...agent, title: "Requirements Analyst · interview" }), true);
  assert.equal(isOrchestraAgentCard({ ...agent, prompt: "", promptOmitted: true }), true);
  assert.equal(isOrchestraAgentCard({ ...agent, prompt: "" }), false);
  assert.equal(isOrchestraAgentCard({ ...agent, prompt: "Explore the repo" }), false);
  assert.equal(
    isOrchestraAgentCard({ ...agent, title: "Explore the repo", promptOmitted: true }),
    false,
  );
  assert.equal(
    isOrchestraAgentCard({ ...agent, title: "Docs · Read Me", promptOmitted: true }),
    false,
  );
  assert.equal(isOrchestraAgentCard({ ...agent, title: null, promptOmitted: true }), false);
  assert.equal(isOrchestraAgentCard({ ...agent, type: "dynamic_tool" }), false);
});

test("a call tells a model that cannot read the entry or run commands to refuse", () => {
  const lines = call().split("\n");
  assert.equal(lines.at(-2), "Before anything else, read and follow " + entry);
  assert.equal(lines.at(-1), cannotConduct);
});

test("a multi-line request survives unchanged", () => {
  const request = "Line one.\n\nLine three with 🎼 and a --- marker lookalike.\n";
  const parsed = parseCall(call(request));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.call.request, request);
});

test("a changed request line is refused by the hash", () => {
  const lines = call().split("\n");
  lines[1] = "Add two health check endpoints.";
  const parsed = parseCall(lines.join("\n"));
  assert.equal(parsed.ok, false);
  if (!parsed.ok) assert.equal(parsed.reason, "request hash does not match");
});

test("a second marker or a second call line is refused", () => {
  const text = call();
  const doubled = text + "\n--- orchestra-call orchestra-20260101-1200-abcd ---\n";
  assert.equal(parseCall(doubled).ok, false);
  const twoLines = text + "\n" + text.split("\n")[3];
  assert.equal(parseCall(twoLines).ok, false);
});

test("a ticket that does not match its marker is refused", () => {
  const text = call().replace(
    "--- orchestra-call orchestra-20260101-1200-abcd ---",
    "--- orchestra-call orchestra-20260101-1200-zzzz ---",
  );
  const parsed = parseCall(text);
  assert.equal(parsed.ok, false);
});

test("a plain message is not a call", () => {
  assert.equal(parseCall("hello").ok, false);
  assert.equal(parseCall("").ok, false);
});

test("sha256 matches node:crypto", () => {
  const cases = ["", "ascii", "🎼 Orchestra", "a".repeat(64 * 1024), "line\nline\ttab"];
  for (const value of cases) {
    assert.equal(sha256(value), createHash("sha256").update(value, "utf8").digest("hex"));
  }
});

test("newTicket uses the documented form", () => {
  const ticket = newTicket(new Date("2026-03-04T05:06:00Z"), () => 0.5);
  assert.match(ticket, /^orchestra-20260304-0506-[0-9a-f]{4}$/);
  assert.equal(ticket, "orchestra-20260304-0506-8888");
});

test("a plain message starts a run when Orchestra is on and no run is live in the thread", () => {
  const base = { enabled: true, live: false, prompt: "Do it." };
  assert.equal(shouldStart(base), true);
  assert.equal(shouldStart({ ...base, enabled: false }), false);
  assert.equal(shouldStart({ ...base, live: true }), false);
  assert.equal(shouldStart({ ...base, prompt: "   " }), false);
  assert.equal(shouldStart({ ...base, prompt: "/orchestra status" }), false);
  assert.equal(shouldStart({ ...base, prompt: call() }), false);
});

test("snapshotSchema accepts a good snapshot and rejects bad ones", () => {
  const good = {
    schema: 1,
    orchestrations: [
      {
        id: "full-team",
        name: "Full team",
        revision: 2,
        archived: false,
        damaged: false,
        starter: true,
        approval: "follow-thread",
        agents: [
          {
            role: "backend",
            name: "Backend",
            permission: "writes-code",
            model: { instanceId: "claude", model: "opus" },
          },
        ],
      },
    ],
  };
  const parsed = snapshotSchema(good);
  assert.equal(parsed?.orchestrations[0]?.agents[0]?.name, "Backend");
  assert.equal(findOrchestration(parsed, "full-team")?.revision, 2);
  assert.equal(snapshotSchema({ schema: 2, orchestrations: [] }), null);
  assert.equal(snapshotSchema({ schema: 1 }), null);
  assert.equal(
    snapshotSchema({
      schema: 1,
      orchestrations: [{ id: "x", name: "X", revision: 1, approval: "sometimes", agents: [] }],
    }),
    null,
  );
  assert.equal(
    snapshotSchema({
      schema: 1,
      orchestrations: [
        { id: "x", name: "X", revision: 1, approval: "always", agents: [{ role: "a" }] },
      ],
    }),
    null,
  );
});

test("groupRuns puts each Orchestra run under its orchestration, newest first", () => {
  const snapshot = snapshotSchema({
    schema: 1,
    orchestrations: [
      { id: "full-team", name: "Full Team", revision: 1, approval: "always", agents: [] },
      { id: "quiet", name: "Quiet", revision: 1, approval: "always", agents: [] },
      { id: "old", name: "Old", revision: 1, approval: "always", agents: [], archived: true },
    ],
  });
  const row = (id: string, orchestration: string, startedAt: string) => ({
    id,
    orchestration,
    status: "completed",
    title: id,
    thread: null,
    startedAt,
    endedAt: null,
  });
  const groups = groupRuns(
    [
      row("a", "full-team", "2026-12-01T00:00:00Z"),
      row("b", "full-team", "2026-12-03T00:00:00Z"),
      row("c", "gone", "2026-12-02T00:00:00Z"),
      row("d", "", "2026-12-04T00:00:00Z"),
    ],
    snapshot,
  );
  assert.deepEqual(
    groups.map((group) => [group.name, group.runs.map((run) => run.id)]),
    [
      ["Unknown orchestration", ["d"]],
      ["Full Team", ["b", "a"]],
      ["gone", ["c"]],
      ["Quiet", []],
    ],
  );
});

test("flowOf splits each step's way forward from its loops back", () => {
  const model = { instanceId: "codex", model: "gpt" };
  const snapshot = snapshotSchema({
    schema: 1,
    orchestrations: [
      {
        id: "x",
        name: "X",
        revision: 1,
        approval: "always",
        agents: [
          { role: "coder", name: "Coder", permission: "edit-and-commit", model, skills: ["s"] },
        ],
        route: [
          { node: "code", label: "Code", kind: "change", agents: ["coder"], edges: [] },
          {
            node: "score",
            label: "Score",
            kind: "score-review",
            agents: [],
            edges: [
              { outcome: "fix", to: "code", repeat: "fixes", limit: 3 },
              { outcome: "pass", to: "completed" },
            ],
          },
        ],
      },
    ],
  });
  const flow = flowOf(snapshot!.orchestrations[0]!);
  assert.deepEqual(
    flow[0]?.agents.map((agent) => agent.skills),
    [["s"]],
  );
  assert.equal(flow[1]?.next, "pass");
  assert.deepEqual(flow[1]?.loops, [
    { outcome: "fix", to: "Code", toNode: "code", toKind: "change", back: true, limit: 3 },
  ]);
});

test("agents carry a person's name beside their role, starter defaults and edits included", () => {
  const agent = (role: string, name: string) => ({
    role,
    name,
    permission: "read-only",
    model: null,
  });
  const snapshot = snapshotSchema({
    schema: 1,
    orchestrations: [
      {
        id: "full-team",
        name: "Full Team",
        revision: 2,
        approval: "always",
        starter: true,
        agents: [agent("staff", "Staff Engineer"), agent("planner", "Planner")],
      },
      {
        id: "mine",
        name: "Mine",
        revision: 1,
        approval: "always",
        agents: [agent("coder", "Coder")],
      },
      {
        id: "dev-squad",
        name: "Dev Squad",
        revision: 1,
        approval: "always",
        starter: true,
        agents: [agent("planner", "Walter White (Planner)")],
      },
    ],
  });
  const plain = withNames(snapshot, {});
  const [starter, mine, squad] = plain?.orchestrations ?? [];
  assert.equal(agentLabel(starter!.agents[0]!), "Alex (Staff Engineer)");
  assert.equal(agentLabel(mine!.agents[0]!), "Coder");
  assert.equal(agentLabel(squad!.agents[0]!), "Walter White (Planner)");
  assert.equal(defaultOrchestrationId(snapshot, "dev-squad"), "dev-squad");
  assert.equal(defaultOrchestrationId(snapshot, "gone"), "full-team");
  assert.equal(defaultOrchestrationId(null, "dev-squad"), "dev-squad");
  const own = snapshotSchema({
    schema: 1,
    orchestrations: [
      { id: "dev-squad", name: "Mine", revision: 1, approval: "always", agents: [] },
    ],
  });
  assert.equal(defaultOrchestrationId(own, "dev-squad"), "full-team");
  const names = renamed(
    renamed({}, "mine", "coder", "  Ada   Lovelace "),
    "full-team",
    "planner",
    "",
  );
  const edited = withNames(snapshot, names);
  assert.equal(agentLabel(edited!.orchestrations[1]!.agents[0]!), "Ada Lovelace (Coder)");
  assert.equal(agentLabel(edited!.orchestrations[0]!.agents[1]!), "Planner");
  assert.equal(renamed({}, "x", "y", "z".repeat(90)).x?.y?.length, 40);
  assert.equal(withNames(null, {}), null);
  assert.equal(initials("Moudy (SWE, Planner)"), "M");
  assert.equal(initials("Ada Lovelace(Planner)"), "AL");
  assert.equal(initials("Requirements Analyst"), "RA");
  assert.equal(initials("(odd)"), "(");
  const odd = snapshotSchema({
    schema: 1,
    orchestrations: [
      {
        id: "constructor",
        name: "X",
        revision: 1,
        approval: "always",
        agents: [agent("length", "L")],
      },
    ],
  });
  assert.equal(agentLabel(withNames(odd, {})!.orchestrations[0]!.agents[0]!), "L");
  assert.equal(renamed({}, "x", "y", "A\u202Eb").x?.y, "Ab");
});

test("the call carries the thread mode only when it is a known mode", () => {
  const base = {
    orchestration: "team",
    revision: 1,
    name: "Team",
    thread: "new",
    request: "Do it",
    ticket: "orchestra-20261215-1200-abcd",
    entry,
  };
  assert.match(buildCall({ ...base, runtimeMode: "auto" }), /\norchestra-mode v1 · auto\n/);
  assert.doesNotMatch(buildCall({ ...base, runtimeMode: "root" }), /orchestra-mode/);
  assert.doesNotMatch(buildCall(base), /orchestra-mode/);
  assert.equal(parseCall(buildCall({ ...base, runtimeMode: "full-access" })).ok, true);
});

const entryOf = (over: Partial<RunEntry> = {}): RunEntry => ({
  ticket: "t1",
  title: "Orchestra · Full Team · Add a greeting t1",
  state: "running",
  startedAt: 1000,
  updatedAt: 5000,
  working: [{ title: "Leo · implement", role: "implementer" }],
  orchestration: "full-team",
  thread: "th-1",
  ...over,
});

test("the published run list is read, and a damaged entry is left out", () => {
  const good = entryOf();
  assert.deepEqual(parseRunIndex({ schema: 1, runs: [good, { ticket: 5 }, null] }), [good]);
  assert.equal(parseRunIndex({ schema: 2, runs: [] }), null);
  assert.equal(parseRunIndex("nope"), null);
  const { working: _working, ...run } = good;
  const view = parseRunView({
    schema: 1,
    ...run,
    steps: [
      { step: "n-plan-1", kind: "agent", title: "Noah · plan", state: "done", startedAt: 1 },
      7,
    ],
  });
  assert.equal(view?.steps.length, 1);
  assert.equal(parseRunView({ schema: 1, ...run }), null);
});

test("a thread finds its own run by ticket first, then by thread, newest first", () => {
  const old = entryOf({ ticket: "t0", startedAt: 10 });
  const mine = entryOf();
  const other = entryOf({ ticket: "t2", thread: "th-2", startedAt: 9000 });
  assert.equal(threadRun([old, mine, other], "th-1", undefined)?.ticket, "t1");
  assert.equal(threadRun([old, mine, other], null, "t2")?.ticket, "t2");
  assert.equal(threadRun([other], "th-1", undefined), null);
  assert.equal(threadRun([mine], null, undefined), null);
});

test("a running run is orphaned only once its thread is known to be idle", () => {
  const running = entryOf();
  assert.equal(orphanedTicket(running, false), running.ticket);
  assert.equal(orphanedTicket(running, true), null);
  assert.equal(orphanedTicket(running, null), null);
  assert.equal(orphanedTicket(entryOf({ state: "waiting", working: [] }), false), null);
  assert.equal(orphanedTicket(entryOf({ state: "completed", working: [] }), false), null);
  assert.equal(orphanedTicket(null, false), null);
});

test("a locally saved ticket survives an empty or stale loaded index until a terminal result", () => {
  const ended = entryOf({ state: "completed", ticket: "old" });
  const catalog = parseRunCatalog({ schema: 1, runs: [ended], retired: ["older"] });
  assert.deepEqual([...(catalog?.knownTickets ?? [])], ["old", "older"]);
  assert.equal(catalog?.runs.length, 1);
  assert.equal(followUp(null, "th-1", "idle", "new", true), null);
  assert.equal(followUp(null, "th-1", "idle", "new", false), "new");
  assert.equal(followUp(ended, "th-1", "idle", "new", false), "new");
  assert.equal(followUp(ended, "th-1", "idle", "old", false), undefined);
  assert.equal(followUp(null, "th-1", "running", "new", false), undefined);
  assert.equal(followUp(ended, null, "idle", "new", false), undefined);
  assert.equal(followUp(entryOf({ state: "paused" }), "th-1", "idle", undefined, false), "t1");
});

test("an idle follow-up resumes before and after the grace period, only in this thread", () => {
  const paused = entryOf({ state: "paused", working: [] });
  for (const state of ["running", "waiting", "paused"] as const)
    assert.equal(resumeTicket(entryOf({ state }), "th-1", "idle"), "t1");
  for (const state of ["completed", "stopped"] as const)
    assert.equal(resumeTicket(entryOf({ state }), "th-1", "idle"), undefined);
  assert.equal(resumeTicket(paused, "other", "idle"), undefined);
  assert.equal(resumeTicket(paused, "th-1", "running"), undefined);
  assert.equal(threadRun([paused], "other", "t1"), null);
  assert.equal(activityOf(paused), "paused");
  assert.match(runWords(paused), /paused/i);
  assert.deepEqual(workingRoles(paused), []);
  assert.equal(orphanedTicket(paused, false), null);
  assert.deepEqual(parseRunIndex({ schema: 1, runs: [paused] }), [paused]);
  assert.match(
    stopPlan(entry, "orchestra-20261217-1009-bdad", 9)?.command ?? "",
    /--checkpoint 9$/,
  );
});

test("the menu names the agent that works now, and the button shows the run's state", () => {
  const running = entryOf();
  assert.equal(runWords(running), "Leo is working");
  assert.deepEqual([activityOf(running), workingRoles(running)], ["working", ["implementer"]]);
  const two = entryOf({ working: [{ title: "Omar · test" }, { title: "Lina · test" }] });
  assert.equal(runWords(two), "Omar, Lina are working");
  const waiting = entryOf({ state: "waiting", working: [] });
  assert.deepEqual(
    [runWords(waiting), activityOf(waiting), workingRoles(waiting)],
    ["The run waits for your answer", "waiting", []],
  );
  const done = entryOf({ state: "completed", working: [] });
  assert.deepEqual([runWords(done), activityOf(done)], ["Run completed", null]);
  assert.deepEqual([runWords(null), activityOf(null)], ["No run in this thread yet", null]);
  assert.deepEqual(
    [running, waiting, done, null].map((run) => threadLive(run, "ready")),
    [true, true, false, false],
  );
  assert.deepEqual(
    ["running", "connecting", "ready", "disconnected", undefined].map((phase) =>
      threadLive(done, phase),
    ),
    [true, true, false, false, false],
  );
});

const route = ["interview", "confirm", "implement", "review", "score", "report"];

function stepOf(step: string, state: string, more: Partial<RunStep> = {}): RunStep {
  return { step, kind: "agent", title: "Sam · " + step, state, startedAt: 1, ...more };
}

function viewOf(state: RunView["state"], steps: readonly RunStep[], reason?: string): RunView {
  const view = { ticket: "t1", title: "Run", state, startedAt: 1, updatedAt: 2, steps };
  return reason === undefined ? view : { ...view, reason };
}

test("the route marks what is done, what works now and what is still ahead", () => {
  const working = viewOf("running", [
    stepOf("n-interview-1", "done", { node: "interview" }),
    stepOf("n-implement-1", "running", { node: "implement" }),
  ]);
  assert.deepEqual(routeMarks(route, working), [
    "done",
    "passed",
    "running",
    "ahead",
    "ahead",
    "ahead",
  ]);
  const asked = viewOf("waiting", [
    stepOf("n-interview-1", "done", { node: "interview" }),
    stepOf("n-confirm-1-76bbe537", "waiting", { kind: "ask", title: "Which name?" }),
  ]);
  assert.deepEqual(routeMarks(route, asked).slice(0, 3), ["done", "waiting", "ahead"]);
  assert.deepEqual(
    routeMarks(route, viewOf("running", [])),
    route.map(() => "ahead"),
  );
});

test("a correction round puts the later steps ahead again, and a finished run marks them all", () => {
  const again = viewOf("running", [
    stepOf("n-implement-1", "done", { node: "implement" }),
    stepOf("n-review-1", "done", { node: "review" }),
    stepOf("n-implement-2", "running", { node: "implement" }),
  ]);
  assert.deepEqual(routeMarks(route, again), [
    "passed",
    "passed",
    "running",
    "ahead",
    "ahead",
    "ahead",
  ]);
  const finished = viewOf("completed", [
    stepOf("n-interview-1", "done", { node: "interview" }),
    stepOf("n-implement-1", "done", { node: "implement" }),
    stepOf("n-report-1", "done", { node: "report" }),
  ]);
  assert.deepEqual(routeMarks(route, finished), [
    "done",
    "passed",
    "done",
    "passed",
    "passed",
    "done",
  ]);
  const stopped = viewOf("stopped", [
    stepOf("n-implement-1", "failed", { node: "implement" }),
    stepOf("n-elsewhere-1", "done", { node: "elsewhere" }),
  ]);
  assert.deepEqual(routeMarks(route, stopped).slice(1, 4), ["passed", "failed", "ahead"]);
  const testers = viewOf("running", [
    stepOf("n-test-1-a", "done", { node: "test" }),
    stepOf("n-test-1-b", "running", { node: "test" }),
    stepOf("n-test-1-c", "failed", { node: "test" }),
  ]);
  assert.deepEqual(routeMarks(["test", "report"], testers), ["running", "ahead"]);
  const longer = viewOf("waiting", [stepOf("n-test-2-1-ab12", "waiting", { kind: "ask" })]);
  assert.deepEqual(routeMarks(["test", "test-2"], longer), ["passed", "waiting"]);
});

test("a failed step stays failed after its pause question, until a retry passes", () => {
  const failed = stepOf("n-implement-1", "failed", { node: "implement", role: "implementer" });
  const paused = stepOf("n-implement-1-paused", "waiting", { kind: "ask" });
  const answered = { ...paused, state: "answered" };
  const retry = stepOf("n-implement-1-try2", "done", { node: "implement", role: "implementer" });
  const marks = (state: RunView["state"], steps: readonly RunStep[]) =>
    routeMarks(route, viewOf(state, steps))[2];
  assert.equal(marks("waiting", [failed, paused]), "waiting");
  assert.equal(marks("stopped", [failed, answered]), "failed");
  assert.equal(marks("running", [failed, answered, retry]), "done");
  const testers = viewOf("stopped", [
    stepOf("n-test-1-a", "done", { node: "test", role: "functional" }),
    stepOf("n-test-1-b", "failed", { node: "test", role: "ux" }),
    stepOf("n-test-1-c", "done", { node: "test", role: "regression" }),
    stepOf("n-test-1-paused", "answered", { kind: "ask" }),
  ]);
  assert.deepEqual(routeMarks(["test", "report"], testers), ["failed", "ahead"]);
  const second = viewOf("waiting", [stepOf("n-review-2-paused", "waiting", { kind: "ask" })]);
  assert.deepEqual(routeMarks(["review", "review-2"], second), ["waiting", "ahead"]);
});

test("the run card says what happens now under the run's state", () => {
  const working = viewOf("running", [
    stepOf("n-interview-1", "done"),
    stepOf("n-implement-1", "running", { title: "Sam · implement" }),
  ]);
  assert.equal(runDetail(working), "implement");
  const three = viewOf("running", [
    stepOf("n-test-1-a", "running", { title: "Omar · test" }),
    stepOf("n-test-1-b", "running", { title: "Lina · test" }),
  ]);
  assert.equal(runDetail(three), "test");
  const asked = viewOf("waiting", [
    stepOf("n-confirm-1-ab", "waiting", { kind: "ask", title: "Which name?" }),
  ]);
  assert.equal(runDetail(asked), "Which name?");
  const finished = viewOf("completed", [
    stepOf("n-interview-1", "done"),
    stepOf("n-confirm-1-ab", "answered", { kind: "ask" }),
  ]);
  assert.equal(runDetail(finished), "1 agent step");
  assert.equal(runDetail(viewOf("completed", [])), "0 agent steps");
  assert.equal(runDetail(viewOf("stopped", [], "No commit")), "No commit");
  assert.equal(runDetail(viewOf("stopped", [])), "The run stopped.");
  assert.equal(runDetail(null), "");
});

test("conducted runs are listed under their orchestration with the thread's title", () => {
  const rows = runRows(
    [entryOf(), entryOf({ ticket: "t2", state: "stopped", thread: "gone" })],
    new Map([["th-1", "Greeting"]]),
  );
  assert.deepEqual(
    rows.map((row) => [row.id, row.title, row.orchestration, row.endedAt === null]),
    [
      ["run:t1", "Greeting", "full-team", true],
      ["run:t2", "Orchestra · Full Team · Add a greeting t1", "full-team", false],
    ],
  );
});

test("durations read as seconds, minutes and hours, and a run's models come from its steps", () => {
  assert.deepEqual(
    [elapsed(0, 900), elapsed(0, 65_000), elapsed(0, 3_720_000), elapsed(5, 1)],
    ["1s", "1m 5s", "1h 2m", "0s"],
  );
  const model = { instanceId: "codex", model: "gpt-6.2-sol" };
  const steps = [
    {
      step: "a",
      kind: "agent" as const,
      title: "A",
      state: "done",
      startedAt: 1,
      role: "r",
      model,
    },
    { step: "b", kind: "ask" as const, title: "Q", state: "waiting", startedAt: 2 },
  ];
  assert.deepEqual(usedModels(steps), { r: model });
});

test("the delete button builds one fixed archive command or none", () => {
  const entry = "C:\\Users\\A B\\AppData\\Local\\Orchestra\\versions\\3.1.0\\conduct.md";
  const root = "C:/Users/A B/AppData/Local/Orchestra/versions/3.1.0";
  assert.deepEqual(archivePlan(entry, "quick-fix"), {
    command: 'node "' + root + '/bin/orchestra-lib.cjs" archive quick-fix',
    cwd: entry.replace(/\\conduct\.md$/, ""),
    env: {
      ORCHESTRA_LIB_STARTER: root + "/lib/full-team.v2.json",
      COLORTERM: "",
      T3CODE_TERMINAL_SHELL: "",
    },
  });
  const accented = archivePlan("C:/Users/José O'Brien/Orchestra/versions/3.1.0/conduct.md", "a");
  assert.equal(
    accented?.command,
    'node "C:/Users/José O\'Brien/Orchestra/versions/3.1.0/bin/orchestra-lib.cjs" archive a',
  );
  for (const id of ["", "Quick", "a b", "a;calc", "a\nb", "a\n", 'a"', "$(x)", "a".repeat(65)])
    assert.equal(archivePlan(entry, id), null, id);
  for (const path of [
    "__ORCHESTRA_ENTRY__",
    "C:\\a$b\\conduct.md",
    "C:\\a%b\\conduct.md",
    'C:\\a"b\\conduct.md',
    "C:\\a`b\\conduct.md",
    "C:\\a&b\\conduct.md",
  ])
    assert.equal(archivePlan(path, "quick-fix"), null, path);
});

test("macOS version folders build archive and stop commands", () => {
  const entry = "/Users/u/Library/Application Support/Orchestra/versions/3.6.0/conduct.md";
  const folder = "/Users/u/Library/Application Support/Orchestra/versions/3.6.0";
  assert.deepEqual(archivePlan(entry, "quick-fix"), {
    command:
      'node "/Users/u/Library/Application Support/Orchestra/versions/3.6.0/bin/orchestra-lib.cjs" archive quick-fix',
    cwd: folder,
    env: {
      ORCHESTRA_LIB_STARTER:
        "/Users/u/Library/Application Support/Orchestra/versions/3.6.0/lib/full-team.v2.json",
      COLORTERM: "",
      T3CODE_TERMINAL_SHELL: "",
    },
  });
  assert.deepEqual(stopPlan(entry, "orchestra-20261217-1009-bdad"), {
    command:
      'node "/Users/u/Library/Application Support/Orchestra/versions/3.6.0/bin/orchestra-run.cjs" stop orchestra-20261217-1009-bdad --thread-idle',
    cwd: folder,
    env: { COLORTERM: "", T3CODE_TERMINAL_SHELL: "" },
  });
  assert.equal(archivePlan("/Users/u/a$b/Orchestra/versions/3.6.0/conduct.md", "quick-fix"), null);
});

test("a stop runs orchestra-run stop for a valid ticket from the version folder", () => {
  const entry = "C:\\Users\\A B\\AppData\\Local\\Orchestra\\versions\\3.2.1\\conduct.md";
  const root = "C:/Users/A B/AppData/Local/Orchestra/versions/3.2.1";
  assert.deepEqual(stopPlan(entry, "orchestra-20261217-1009-bdad"), {
    command:
      'node "' + root + '/bin/orchestra-run.cjs" stop orchestra-20261217-1009-bdad --thread-idle',
    cwd: entry.replace(/\\conduct\.md$/, ""),
    env: { COLORTERM: "", T3CODE_TERMINAL_SHELL: "" },
  });
  for (const ticket of [
    "",
    "t1",
    "orchestra-20261217-1009-bdad;calc",
    "orchestra-20261217-1009-BDAD",
  ])
    assert.equal(stopPlan(entry, ticket), null, ticket);
  assert.equal(stopPlan("C:\\a&b\\conduct.md", "orchestra-20261217-1009-bdad"), null);
  const short = "C:\\Users\\TESTUS~1\\AppData\\Local\\Orchestra\\conduct.md";
  assert.equal(
    stopPlan(short, "orchestra-20261217-1009-bdad", 4)?.cwd,
    "C:\\Users\\TESTUS~1\\AppData\\Local\\Orchestra",
  );
});

test("an orchestration is gone when the library archived it or no longer lists it", () => {
  const listed = (archived: boolean) =>
    snapshotSchema({
      schema: 1,
      orchestrations: [
        { id: "mine", name: "Mine", revision: 1, approval: "always", archived, agents: [] },
      ],
    });
  assert.equal(gone(listed(false), "mine"), false);
  assert.equal(gone(listed(true), "mine"), true);
  assert.equal(gone(listed(false), "other"), true);
  assert.equal(gone(null, "mine"), false);
});

test("a delete opens, writes, waits for the library and always closes", async () => {
  const run = async (script: { open?: boolean; write?: boolean; archivedAt?: number }) => {
    const calls: string[] = [];
    let polls = 0;
    const outcome = await runCommand(
      {
        open: async () => (calls.push("open"), script.open ?? true),
        write: async () => (calls.push("write"), script.write ?? true),
        close: async () => calls.push("close"),
        done: async () => (calls.push("read"), (polls += 1) === script.archivedAt),
        pause: async () => calls.push("pause"),
      },
      3,
    );
    return outcome + ": " + calls.join(" ");
  };
  assert.equal(await run({ archivedAt: 2 }), "done: open write pause read pause read pause close");
  assert.equal(await run({}), "failed: open write pause read pause read pause read close");
  assert.equal(await run({ write: false }), "unavailable: open write close");
  assert.equal(await run({ open: false }), "unavailable: open close");
});

test("the menu times the working agent and shows the model it runs on, only during a run", () => {
  const sol = { instanceId: "codex", model: "gpt-6.2-sol" };
  const astra = { instanceId: "codex", model: "gpt-6.3-astra" };
  const step = (state: string, startedAt: number, extra = {}) => ({
    step: "n-x-1",
    kind: "agent" as const,
    title: "x",
    state,
    startedAt,
    ...extra,
  });
  const view = {
    ticket: "t",
    title: "t",
    state: "running" as const,
    startedAt: 0,
    updatedAt: 0,
    steps: [
      step("completed", 1, { role: "implementer", model: sol }),
      step("running", 7, { role: "implementer", model: astra }),
      step("completed", 2, { role: "lead" }),
    ],
  };
  assert.equal(agentSince(view, "implementer"), 7);
  assert.equal(agentSince(view, "lead"), null);
  assert.deepEqual(agentRanModel(view, "implementer"), astra);
  assert.equal(agentRanModel(view, "lead"), undefined);
  const stopped = { ...view, state: "stopped" as const };
  assert.equal(agentSince(stopped, "implementer"), null);
  assert.equal(agentRanModel(stopped, "implementer"), undefined);
  assert.equal(agentSince(null, "implementer"), null);
});

test("a busy thread locks the menu only while the run just sent is not listed yet", () => {
  assert.equal(runStarting(null, undefined), false);
  assert.equal(runStarting(entryOf({ state: "stopped" }), "t1"), false);
  assert.equal(runStarting(entryOf({ state: "stopped" }), "t2"), true);
  assert.equal(runStarting(null, "t2"), true);
});
