import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  agentLabel,
  agentSteps,
  agentWaits,
  runActivity,
  autoApproval,
  buildCall,
  currentNode,
  renamed,
  rolesAt,
  runModels,
  findOrchestration,
  flowOf,
  groupRuns,
  newTicket,
  noticesOf,
  parseCall,
  pickRun,
  sha256,
  shouldStart,
  snapshotSchema,
  withNames,
  type RunDetail,
  type ThreadEntry,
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

test("shouldStart is true only for a first, plain, enabled send", () => {
  const base = { enabled: true, routeKind: "draft", latestUserMessageAt: null, prompt: "Do it." };
  assert.equal(shouldStart(base), true);
  assert.equal(shouldStart({ ...base, enabled: false }), false);
  assert.equal(
    shouldStart({ ...base, routeKind: "thread", latestUserMessageAt: "2026-01-01T00:00:00Z" }),
    false,
  );
  assert.equal(shouldStart({ ...base, prompt: "   " }), false);
  assert.equal(shouldStart({ ...base, prompt: "/orchestra status" }), false);
  assert.equal(shouldStart({ ...base, prompt: call() }), false);
  assert.equal(shouldStart({ ...base, routeKind: "thread", latestUserMessageAt: null }), true);
});

test("pickRun takes the run of the ticket, else the newest orchestra run", () => {
  const runs = [
    { id: "a", workflow: "orchestra", startedAt: "2026-01-01T00:00:00Z", tags: ["ticket:t0"] },
    { id: "b", workflow: "orchestra", startedAt: "2026-01-02T00:00:00Z", tags: [] },
    { id: "c", workflow: "orchestra-save", startedAt: "2026-01-03T00:00:00Z", tags: [] },
  ];
  assert.equal(pickRun(runs)?.id, "b");
  assert.equal(pickRun([], "t1"), null);
  assert.equal(
    pickRun([{ id: "d", workflow: "other", startedAt: "x", tags: ["ticket:t1"] }], "t1")?.id,
    "d",
  );
  assert.equal(pickRun([], "t1")?.id, undefined);
  assert.equal(pickRun(runs, "t0")?.id, "a");
  assert.equal(pickRun(runs, "t9"), null);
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

const detail = (over: Partial<RunDetail> = {}): RunDetail => ({
  run: { id: "run-1", workflow: "orchestra", state: "running", tags: [] },
  steps: [
    { id: "n-requirements-1-done", label: "Requirements", state: "done", outcome: "accepted" },
    { id: "n-backend-1", label: "Backend", state: "running" },
  ],
  questions: [],
  ...over,
});

test("noticesOf turns steps, questions and the final state into notices", () => {
  const model = { instanceId: "codex", model: "gpt-5" };
  const snapshot = snapshotSchema({
    schema: 1,
    orchestrations: [
      {
        id: "full-team",
        name: "Full team",
        revision: 1,
        approval: "always",
        agents: [{ role: "implementer", name: "Ada", permission: "writes-code", model }],
        route: [
          { node: "backend", label: "Backend", kind: "agent", agents: ["implementer"], edges: [] },
          { node: "requirements", label: "Requirements", agents: ["analyst", "lead"] },
        ],
      },
    ],
  });
  const chosen = snapshot?.orchestrations[0] ?? null;
  assert.deepEqual(rolesAt(chosen, "backend"), ["implementer"]);
  assert.deepEqual(rolesAt(chosen, "unknown"), []);
  const notices = noticesOf(
    detail({
      questions: [{ id: "q1", title: "Which database?" }],
      run: { id: "run-1", workflow: "orchestra", state: "completed", tags: [] },
    }),
    chosen,
  );
  const labels = notices.map((notice) => notice.label);
  assert.ok(labels.includes("Backend completed") === false);
  assert.ok(labels.includes("Requirements completed"));
  assert.equal(labels[0], "Orchestra Full team started");
  assert.deepEqual(notices.find((notice) => notice.label === "Now Ada started")?.model, model);
  assert.equal(notices.find((notice) => notice.label === "Now Ada started")?.tone, "working");
  assert.equal(notices.find((notice) => notice.label === "Requirements completed")?.model, null);
  assert.ok(labels.includes("Orchestra needs you · Which database?"));
  assert.ok(labels.includes("Orchestra finished · completed"));

  const stopped = noticesOf(
    detail({
      run: { id: "r", workflow: "orchestra", state: "stopped", reason: "no tests", tags: [] },
    }),
    chosen,
  );
  assert.ok(stopped.some((notice) => notice.label === "Orchestra stopped · no tests"));
});

test("currentNode follows the running step then the last finished one", () => {
  assert.equal(currentNode(detail()), "backend");
  assert.equal(
    currentNode(
      detail({ steps: [{ id: "n-requirements-1-done", label: "Requirements", state: "done" }] }),
    ),
    "requirements",
  );
  assert.equal(currentNode(detail({ steps: [], questions: [{ id: "q", title: "t" }] })), null);
});

test("autoApproval answers once, only for the entry that started the run", () => {
  const started: ThreadEntry = {
    orchestration: "full-team",
    revision: 3,
    ticket: "t1",
    requestSha256: "abc",
    project: "C:\\work",
  };
  const waiting = detail({
    run: {
      id: "run-1",
      workflow: "orchestra",
      state: "waiting",
      tags: ["orchestra", "orch:full-team", "rev:3", "ticket:t1"],
    },
    steps: [],
    questions: [{ id: "q1", title: "Approve scope", policy: "follow-thread" }],
    intake: { project: "c:/work/", requestSha256: "abc" },
  });
  assert.equal(autoApproval(started, waiting, "auto"), "q1");
  assert.equal(autoApproval(started, waiting, "full-access"), "q1");
  assert.equal(autoApproval(started, waiting, "approval-required"), null);
  assert.equal(autoApproval({ ...started, approved: "q1" }, waiting, "auto"), null);
  assert.equal(autoApproval(started, { ...waiting, questions: [] }, "auto"), null);
  const blocked = { id: "q1", title: "t", policy: "follow-thread", blocked: true };
  assert.equal(autoApproval(started, { ...waiting, questions: [blocked] }, "auto"), null);
  assert.equal(
    autoApproval(
      started,
      { ...waiting, questions: [{ id: "q1", title: "t", policy: "always" }] },
      "auto",
    ),
    null,
  );
  const foreign = { ...waiting, run: { ...waiting.run, tags: ["ticket:t2"] } };
  assert.equal(autoApproval(started, foreign, "auto"), null);
  assert.equal(autoApproval(null, waiting, "auto"), null);
  const otherRequest = { ...waiting, intake: { project: "C:\\work", requestSha256: "def" } };
  assert.equal(autoApproval(started, otherRequest, "auto"), null);
  const otherProject = { ...waiting, intake: { project: "D:\\work", requestSha256: "abc" } };
  assert.equal(autoApproval(started, otherProject, "auto"), null);
  const otherRevision = {
    ...waiting,
    run: { ...waiting.run, tags: ["orch:full-team", "rev:4", "ticket:t1"] },
  };
  assert.equal(autoApproval(started, otherRevision, "auto"), null);
  const running = { ...waiting, run: { ...waiting.run, state: "running" } };
  assert.equal(autoApproval(started, running, "auto"), null);
  const unstarted: ThreadEntry = { orchestration: "full-team", revision: 3 };
  assert.equal(autoApproval(unstarted, waiting, "auto"), null);
});

test("noticesOf reads retried steps, node ids with hyphens and an automatic approval", () => {
  const notices = noticesOf(
    detail({
      steps: [
        { id: "n-code-review-2-try2", label: "n-code-review-2-try2", state: "running" },
        {
          id: "n-code-review-1-done",
          label: "n-code-review-1-done",
          state: "done",
          outcome: "fix",
        },
        { id: "intake", label: "intake", state: "done" },
      ],
    }),
    null,
    "auto",
  );
  assert.deepEqual(
    notices.map((notice) => notice.label),
    [
      "Orchestra started",
      "Now code-review started",
      "code-review completed",
      "Scope approved automatically",
    ],
  );
  assert.equal(
    currentNode(detail({ steps: [{ id: "n-code-review-3", label: "x", state: "running" }] })),
    "code-review",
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
  const row = (id: string, tags: string[], startedAt: string, workflow = "orchestra") => ({
    id,
    workflow,
    tags,
    status: "completed",
    title: id,
    thread: null,
    startedAt,
    endedAt: null,
  });
  const groups = groupRuns(
    [
      row("a", ["orch:full-team"], "2026-12-01T00:00:00Z"),
      row("b", ["orch:full-team"], "2026-12-03T00:00:00Z"),
      row("c", ["orch:gone"], "2026-12-02T00:00:00Z"),
      row("d", [], "2026-12-04T00:00:00Z", "other"),
      row("e", ["orch:full-team"], "2026-12-05T00:00:00Z", "orchestra-save"),
    ],
    snapshot,
  );
  assert.deepEqual(
    groups.map((group) => [group.name, group.runs.map((run) => run.id)]),
    [
      ["Designer saves", ["e"]],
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

test("runModels reads the models a run used: its per-agent pick, then its slot", () => {
  const stored = {
    document: {
      roles: [
        { id: "coder", model: { primary: "coding" } },
        { id: "reviewer", model: { primary: "reasoning" } },
        { id: "tester", model: { primary: "testing" } },
      ],
      modelSlots: {
        coding: { instanceId: "codex", model: "gpt" },
        reasoning: { instanceId: "claudeAgent", model: "opus" },
        testing: null,
      },
    },
  };
  const intake = { models: { "role:reviewer": { instanceId: "glm", model: "glm-5" } } };
  assert.deepEqual(runModels(intake, stored), {
    coder: { instanceId: "codex", model: "gpt" },
    reviewer: { instanceId: "glm", model: "glm-5" },
    tester: null,
  });
  assert.equal(runModels({}, null), undefined);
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
    ],
  });
  const plain = withNames(snapshot, {});
  const [starter, mine] = plain?.orchestrations ?? [];
  assert.equal(agentLabel(starter!.agents[0]!), "Alex (Staff Engineer)");
  assert.equal(agentLabel(mine!.agents[0]!), "Coder");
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

const gpt = { instanceId: "codex", model: "gpt-5" };
const team = () =>
  snapshotSchema({
    schema: 1,
    orchestrations: [
      {
        id: "team",
        name: "Team",
        revision: 1,
        approval: "always",
        agents: [
          { role: "implementer", name: "Ada", permission: "writes-code", model: gpt },
          { role: "functional", name: "Functional", permission: "isolated-test", model: gpt },
          { role: "ux", name: "UX", permission: "isolated-test", model: gpt },
        ],
        route: [
          { node: "backend", label: "Backend", agents: ["implementer"] },
          { node: "test-all", label: "Tests", agents: ["functional", "ux"] },
        ],
      },
    ],
  })?.orchestrations[0] ?? null;

test("agentWaits keeps only this run's agent threads that wait for the user", () => {
  const shell = (id: string, runId: string | null, approvals: boolean, input = false) => ({
    id,
    environmentId: "env",
    workflowRun: runId === null ? null : { runId, step: "n-backend-1" },
    hasPendingApprovals: approvals,
    hasPendingUserInput: input,
  });
  const shells = [
    shell("a", "run-1", true),
    shell("b", "run-1", false, true),
    shell("c", "run-1", false),
    shell("d", "run-2", true),
    shell("e", null, true),
    { ...shell("f", "run-1", true), environmentId: "other" },
  ];
  assert.deepEqual(agentWaits(shells, "env", "run-1"), [
    { thread: "a", step: "n-backend-1", approval: true },
    { thread: "b", step: "n-backend-1", approval: false },
  ]);
  assert.deepEqual(agentWaits(shells, "env", null), []);
});

test("a waiting agent is named in the main thread and links to its own thread", () => {
  const waits = [
    { thread: "t1", step: "n-backend-1-try2", approval: true },
    { thread: "t2", step: "n-test-all-1-try2-ux-alt1", approval: false },
  ];
  const notices = noticesOf(detail(), team(), undefined, undefined, waits);
  const asking = notices.filter((notice) => notice.thread !== undefined);
  assert.deepEqual(
    asking.map((notice) => [notice.label, notice.thread, notice.approval, notice.tone]),
    [
      ["Ada needs your approval", "t1", true, "waiting"],
      ["UX has a question for you", "t2", false, "waiting"],
    ],
  );
  const finished = detail({ run: { id: "run-1", workflow: "o", state: "completed", tags: [] } });
  assert.equal(
    noticesOf(finished, team(), undefined, undefined, waits).some((notice) => notice.thread),
    false,
  );
});

test("a retried step is announced once, and a stopped run links to the failed agent", () => {
  const notices = noticesOf(
    detail({
      run: { id: "r", workflow: "o", state: "stopped", reason: "Stopped at backend", tags: [] },
      steps: [
        { id: "n-backend-1", label: "Backend", state: "failed", thread: "agent-1" },
        { id: "n-backend-1-paused", label: "paused", state: "done" },
        { id: "n-backend-1-try2", label: "Backend", state: "failed", thread: "agent-2" },
      ],
    }),
    team(),
  );
  assert.equal(notices.filter((notice) => notice.label === "Now Ada started").length, 1);
  const final = notices.at(-1);
  assert.equal(final?.tone, "stopped");
  assert.equal(final?.thread, "agent-2");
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

test("the switch shows work while the run is live and waiting when anyone needs the user", () => {
  const wait = { thread: "t", step: "n-backend-1", approval: true };
  assert.equal(runActivity(null, []), null);
  assert.equal(runActivity(detail(), []), "working");
  assert.equal(runActivity(detail(), [wait]), "waiting");
  assert.equal(runActivity(detail({ questions: [{ id: "q", title: "Scope?" }] }), []), "waiting");
  const done = detail({ run: { id: "r", workflow: "o", state: "completed", tags: [] } });
  assert.equal(runActivity(done, [wait]), null);
});

test("a run whose stored document was cut short still shows the models picked for it", () => {
  const intake = { models: { "role:reviewer": { instanceId: "codex", model: "gpt-6.2-sol" } } };
  assert.deepEqual(runModels(intake, null), {
    reviewer: { instanceId: "codex", model: "gpt-6.2-sol" },
  });
});

test("the window lists only agent steps, named after their agent", () => {
  const steps = [
    { kind: "step", name: "intake" },
    { kind: "agent", name: "n-backend-1" },
    { kind: "step", name: "n-backend-1-git-after" },
    { kind: "ask", name: "n-backend-1-paused" },
    { kind: "agent", name: "n-backend-1-try2" },
    { kind: "agent", name: "n-backend-2" },
    { kind: "agent", name: "n-test-all-1-ux-alt1" },
    { kind: "agent", name: "designer" },
  ];
  assert.deepEqual(
    agentSteps(steps, team()).map((step) => step.name),
    ["Ada", "Ada · try 2", "Ada · round 2", "UX · fallback 1", "designer"],
  );
});

test("nobody is working once the run has ended", () => {
  const ended = detail({ run: { id: "run-1", workflow: "o", state: "completed", tags: [] } });
  assert.equal(currentNode(ended), null);
  assert.equal(currentNode(detail()), "backend");
});

test("an agent on two stops is named with the stop, so its rows stay apart", () => {
  const base = team();
  assert.ok(base);
  const shared = {
    ...base,
    route: [
      ...base.route,
      { node: "fix", label: "Fix", kind: "task", agents: ["implementer"], edges: [] },
    ],
  };
  const steps = [
    { kind: "agent", name: "n-backend-1" },
    { kind: "agent", name: "n-fix-1" },
    { kind: "agent", name: "n-fix-2" },
    { kind: "agent", name: "n-test-all-1-ux" },
  ];
  assert.deepEqual(
    agentSteps(steps, shared).map((step) => step.name),
    ["Ada · Backend", "Ada · Fix", "Ada · Fix · round 2", "UX"],
  );
});

test("a paused run waits for the user on the button", () => {
  const paused = detail({ run: { id: "run-1", workflow: "o", state: "paused", tags: [] } });
  assert.equal(runActivity(paused, []), "waiting");
});
