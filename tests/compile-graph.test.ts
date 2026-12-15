import assert from "node:assert/strict";
import test from "node:test";
import { compileWorkflow, type CompiledGraph } from "../src/application/compile-workflow.ts";
import {
  createWorkflow,
  publishRevision,
  readRevision,
  type LibraryResult,
} from "../src/application/library.ts";
import { completed, policies } from "../src/domain/graph.ts";
import { decodeWorkflow } from "../src/adapters/contracts/workflow.ts";
import type { WorkflowDocument } from "../src/domain/revision.ts";
import {
  edit,
  hash,
  libraryStore,
  node,
  nodeIndex,
  starter,
  type Editable,
} from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };

function compiled(document: WorkflowDocument): CompiledGraph {
  const result = compileWorkflow(document, hash);
  assert.ok(result.ok, JSON.stringify(!result.ok && result.diagnostics));
  return result.graph;
}

function refused(document: WorkflowDocument) {
  const result = compileWorkflow(document, hash);
  assert.equal(result.ok, false);
  return result.ok ? [] : result.diagnostics.map((d) => [d.code, d.path]);
}

function successPaths(graph: CompiledGraph) {
  const charged = new Set(graph.repeats.map((r) => r.from + ":" + r.outcome));
  const paths: string[][] = [];
  const walk = (id: string, path: string[]) => {
    if (id === completed) return void paths.push(path);
    for (const [outcome, to] of Object.entries(graph.conditions[id]))
      if (!charged.has(id + ":" + outcome)) walk(to, [...path, id]);
  };
  walk(graph.entryId, []);
  return paths;
}

function edgeAt(document: WorkflowDocument, id: string, outcome: string) {
  const n = nodeIndex(document, id);
  return (
    "/nodes/" + n + "/edges/" + document.nodes[n].edges.findIndex((e) => e.outcome === outcome)
  );
}

function inputAt(document: WorkflowDocument, id: string, input: number) {
  return "/nodes/" + nodeIndex(document, id) + "/assignments/0/inputs/" + input;
}

test("US4: every declared outcome has one route and every success path passes the gates", () => {
  const graph = compiled(starter());
  for (const [id, { kind }] of Object.entries(graph.nodes))
    assert.deepEqual(Object.keys(graph.conditions[id]).sort(), [...policies[kind].outcomes].sort());
  const paths = successPaths(graph);
  assert.ok(paths.length > 0);
  for (const path of paths) {
    assert.ok(path.includes("confirm") && path.includes("report"), path.join(">"));
    assert.ok(path.indexOf("confirm") < path.indexOf("implement"));
  }
  assert.deepEqual(
    graph.repeats.map((r) => [r.from, r.outcome, r.counter, r.limit, r.exits]),
    [
      ["confirm", "revise", "approval", 100, ["approve"]],
      ["score", "fix", "reviewFixes", 3, ["pass"]],
      ["validate", "fix", "bugFixes", 3, ["pass"]],
    ],
  );
  assert.deepEqual(graph.joins, { test: ["test-functional", "test-regression", "test-ux"] });
  assert.deepEqual(graph.ports["implement-implementer"], [{ from: "plan", report: "plan" }]);
  assert.equal(graph.sourceMap["edge:score:fix"], edgeAt(starter(), "score", "fix"));
});

function unsafeGraphs() {
  const base = starter();
  const bypass = edit(
    base,
    (d) => delete node(d, "validate").edges.find((e) => e.outcome === "fix")!.repeat,
  );
  const oneBranch = edit(base, (d) =>
    node(d, "implement").assignments[0].inputs.push({ from: "review", report: "review" }),
  );
  const writers = edit(base, (d) => {
    const test = node(d, "test");
    test.assignments.push({ id: "test-writer-a", role: "implementer", inputs: [] });
    test.assignments.push({ id: "test-writer-b", role: "implementer", inputs: [] });
  });
  const testAt = "/nodes/" + nodeIndex(base, "test") + "/assignments/";
  return [
    [bypass, [["uncounted-return", edgeAt(base, "validate", "fix")]]],
    [oneBranch, [["input-not-guaranteed", inputAt(base, "implement", 1)]]],
    [
      writers,
      [
        ["invalid-permission", testAt + "3"],
        ["invalid-permission", testAt + "4"],
      ],
    ],
  ] as const;
}

for (const round of [1, 2]) {
  test(
    "US5 round " + round + ": an unsafe graph cannot be published and names each element",
    async () => {
      const library = libraryStore();
      const created = (await createWorkflow(library.deps, ctx, "Mine", starter())) as LibraryResult;
      assert.ok(created.ok);
      const { workflowId } = created.entry;
      const before = library.snapshot(ctx.projectId);
      for (const [document, expected] of unsafeGraphs()) {
        assert.deepEqual(refused(document), expected);
        const result = await publishRevision(library.deps, ctx, {
          workflowId,
          expectedParent: 1,
          document,
        });
        assert.deepEqual(
          result.ok ? [] : result.diagnostics?.map((d) => [d.code, d.path]),
          expected,
        );
      }
      assert.equal(library.snapshot(ctx.projectId), before);
      assert.ok((await readRevision(library.deps, ctx, workflowId, 1))?.graph);
    },
  );
}

test("A19: unreachable steps, missing routes, malformed inputs, writers before approval and skipped gates", () => {
  const base = starter();
  const at = (id: string) => "/nodes/" + nodeIndex(base, id);
  const cases: [(d: Editable) => void, [string, string][]][] = [
    [
      (d) =>
        d.nodes.push({
          id: "orphan",
          label: "Orphan",
          kind: "summarize",
          assignments: [{ id: "orphan-reporter", role: "reporter", inputs: [] }],
          edges: [{ outcome: "published", to: "completed" }],
        }),
      [["unreachable", "/nodes/9"]],
    ],
    [(d) => node(d, "score").edges.splice(1, 1), [["missing-route", at("score") + "/edges"]]],
    [
      (d) => (node(d, "report").assignments[0].inputs[0].report = "plan"),
      [["malformed-input", inputAt(base, "report", 0)]],
    ],
    [
      (d) => (node(d, "score").edges.find((e) => e.outcome === "pass")!.to = "nowhere"),
      [["unknown-target", edgeAt(base, "score", "pass")]],
    ],
    [
      (d) => (node(d, "validate").edges.find((e) => e.outcome === "pass")!.to = completed),
      [
        ["unreachable", at("report")],
        ["missing-report", "/nodes"],
      ],
    ],
    [
      (d) => {
        d.entry = "plan";
        node(d, "plan").assignments[0].inputs = [];
      },
      [
        ["unreachable", at("confirm")],
        ["unreachable", at("interview")],
        ["missing-approval", "/nodes"],
        ["unapproved-writer", at("implement") + "/assignments/0"],
      ],
    ],
    [
      (d) => (node(d, "score").edges.find((e) => e.outcome === "fix")!.repeat = "missing"),
      [["invalid-repeat", edgeAt(base, "score", "fix") + "/repeat"]],
    ],
    [(d) => (node(d, "score").kind = "custom-script"), [["unknown-kind", at("score") + "/kind"]]],
  ];
  for (const [change, expected] of cases) assert.deepEqual(refused(edit(base, change)), expected);
});

test("review: approval, report order, fresh evidence and step permissions are enforced", () => {
  const base = starter();
  const at = (id: string) => "/nodes/" + nodeIndex(base, id);
  const writer = (id: string) => ({ id: id + "-implementer", role: "implementer", inputs: [] });
  const cases: [(d: Editable) => void, [string, string][]][] = [
    [
      (d) => {
        const revise = node(d, "confirm").edges.find((e) => e.outcome === "revise")!;
        revise.to = "plan";
        delete revise.repeat;
      },
      [
        ["missing-approval", "/nodes"],
        ["unapproved-writer", at("implement") + "/assignments/0"],
      ],
    ],
    [
      (d) => {
        node(d, "report").edges[0].to = "deploy";
        d.nodes.push({
          id: "deploy",
          label: "Deploy",
          kind: "change",
          assignments: [writer("deploy")],
          edges: [{ outcome: "committed", to: completed }],
        });
      },
      [["writer-after-report", "/nodes/9/assignments/0"]],
    ],
    [
      (d) => {
        node(d, "validate").edges.find((e) => e.outcome === "fix")!.to = "patch";
        d.nodes.push({
          id: "patch",
          label: "Patch",
          kind: "change",
          assignments: [writer("patch")],
          edges: [{ outcome: "committed", to: "validate" }],
        });
      },
      [["stale-input", inputAt(base, "validate", 0)]],
    ],
    [
      (d) => {
        node(d, "validate").edges.find((e) => e.outcome === "pass")!.to = "rescope";
        d.nodes.push(
          {
            id: "rescope",
            label: "Rescope",
            kind: "requirements",
            assignments: [{ id: "rescope-analyst", role: "analyst", inputs: [] }],
            edges: [{ outcome: "draft", to: "extra" }],
          },
          {
            id: "extra",
            label: "Extra",
            kind: "change",
            assignments: [writer("extra")],
            edges: [{ outcome: "committed", to: "report" }],
          },
        );
      },
      [
        ["stale-input", inputAt(base, "report", 0)],
        ["missing-approval", "/nodes"],
        ["unapproved-writer", "/nodes/10/assignments/0"],
      ],
    ],
    [
      (d) => (node(d, "test").assignments[1].role = "implementer"),
      [["invalid-permission", at("test") + "/assignments/1"]],
    ],
    [
      (d) => (node(d, "report").assignments[0].role = "implementer"),
      [["invalid-permission", at("report") + "/assignments/0"]],
    ],
    [(d) => (node(d, "score").kind = "constructor"), [["unknown-kind", at("score") + "/kind"]]],
  ];
  for (const [change, expected] of cases) assert.deepEqual(refused(edit(base, change)), expected);
});

test("review: alternative branches that each end in a report compile", () => {
  const document = edit(starter(), (d) => {
    node(d, "validate").edges.find((e) => e.outcome === "pass")!.to = "triage";
    d.nodes.push(
      {
        id: "triage",
        label: "Triage",
        kind: "human",
        assignments: [],
        edges: [
          { outcome: "approve", to: "report" },
          { outcome: "revise", to: "brief" },
        ],
      },
      {
        id: "brief",
        label: "Brief",
        kind: "summarize",
        assignments: [
          {
            id: "brief-reporter",
            role: "reporter",
            inputs: [{ from: "validate", report: "bugs" }],
          },
        ],
        edges: [{ outcome: "published", to: completed }],
      },
    );
  });
  const result = compileWorkflow(document, hash);
  assert.ok(result.ok, JSON.stringify(!result.ok && result.diagnostics));
});

for (const round of ["fresh", "repeat"]) {
  test(
    "US6 " + round + ": a second uncounted way back and a one-branch input are both named",
    () => {
      const base = starter();
      const document = edit(base, (d) => {
        node(d, "validate").edges.find((e) => e.outcome === "pass")!.to = "revalidate";
        d.nodes.push({
          id: "revalidate",
          label: "Second check",
          kind: "validate-bugs",
          assignments: [
            { id: "revalidate-staff", role: "staff", inputs: [{ from: "test", report: "test" }] },
          ],
          edges: [
            { outcome: "fix", to: "implement" },
            { outcome: "pass", to: "report" },
          ],
        });
        node(d, "plan").assignments[0].inputs.push({ from: "score", report: "scores" });
      });
      assert.deepEqual(refused(document), [
        ["input-not-guaranteed", inputAt(base, "plan", 1)],
        ["uncounted-return", "/nodes/9/edges/0"],
      ]);
      const charged = edit(document, (d) => {
        node(d, "revalidate").edges[0].repeat = "bugFixes";
        node(d, "plan").assignments[0].inputs.pop();
      });
      assert.ok(compileWorkflow(charged, hash).ok);
    },
  );
}

test("SC-010: compilation outcomes reopen identically and carry no document text", () => {
  const [[document]] = unsafeGraphs();
  const marked = edit(document, (d) => (d.assets[0].text += " sk-test-secret-0002"));
  const first = compileWorkflow(marked, hash);
  const second = compileWorkflow(structuredClone(marked), hash);
  assert.deepEqual(first, second);
  assert.ok(!JSON.stringify(first).includes("sk-test-secret-0002"));
  assert.deepEqual(compiled(starter()), compiled(starter()));
});

test("the approval policy is part of the execution identity and defaults to always", () => {
  const base = starter();
  const follow = edit(base, (d) => (d.policy = { approval: "follow-thread" }));
  assert.notEqual(compiled(follow).executionDigest, compiled(base).executionDigest);
  const missing = decodeWorkflow({ ...JSON.parse(JSON.stringify(base)), policy: undefined });
  assert.ok(missing.ok);
  assert.deepEqual(missing.document.policy, { approval: "always" });
  assert.equal(compiled(missing.document).executionDigest, compiled(base).executionDigest);
});

test("only a score review carries a threshold and the default is five", () => {
  const base = starter();
  assert.equal(node(base, "score").settings?.fixAbove, 5);
  const implicit = edit(base, (d) => delete node(d, "score").settings);
  assert.equal(compiled(implicit).executionDigest, compiled(base).executionDigest);
  const raised = edit(base, (d) => (node(d, "score").settings = { fixAbove: 7 }));
  assert.notEqual(compiled(raised).executionDigest, compiled(base).executionDigest);
  const elsewhere = edit(base, (d) => (node(d, "review").settings = { fixAbove: 7 }));
  assert.deepEqual(refused(elsewhere), [
    ["invalid-setting", "/nodes/" + nodeIndex(base, "review") + "/settings"],
  ]);
});

function taskRoute(): WorkflowDocument {
  return edit(starter(), (d) => {
    d.budgets = { polish: 2 };
    d.nodes = d.nodes.filter((n) => n.id === "interview" || n.id === "confirm");
    d.layout = {};
    d.nodes.push(
      {
        id: "polish",
        label: "Polish",
        kind: "task",
        assignments: [{ id: "polish-staff", role: "staff", inputs: [] }],
        edges: [
          { outcome: "done", to: "report" },
          { outcome: "fix", to: "polish", repeat: "polish" },
        ],
      },
      {
        id: "report",
        label: "Report",
        kind: "summarize",
        assignments: [{ id: "report-reporter", role: "reporter", inputs: [] }],
        edges: [{ outcome: "published", to: completed }],
      },
    );
    node(d, "interview").edges = [{ outcome: "draft", to: "confirm" }];
    node(d, "confirm").edges = [
      { outcome: "approve", to: "polish" },
      { outcome: "revise", to: "interview", repeat: "approval" },
    ];
  });
}

test("a task step runs any agent and repeats only against a counted allowance", () => {
  const document = taskRoute();
  const graph = compiled(document);
  assert.equal(graph.nodes.polish.kind, "task");
  assert.deepEqual(
    graph.repeats.map((r) => [r.from, r.outcome, r.counter, r.limit]),
    [
      ["confirm", "revise", "approval", 100],
      ["polish", "fix", "polish", 2],
    ],
  );
  const uncounted = edit(document, (d) => delete node(d, "polish").edges[1].repeat);
  assert.deepEqual(refused(uncounted), [["uncounted-return", edgeAt(document, "polish", "fix")]]);
  const writer = edit(document, (d) => (node(d, "polish").assignments[0].role = "implementer"));
  assert.deepEqual(refused(writer), [
    ["invalid-permission", "/nodes/" + nodeIndex(document, "polish") + "/assignments/0"],
  ]);
});

test("a route that reaches approval without a requirements step is refused", () => {
  const direct = edit(starter(), (d) => {
    d.nodes = d.nodes.filter((n) => n.id !== "interview");
    node(d, "plan").assignments[0].inputs = [];
    d.entry = "confirm";
    node(d, "confirm").edges = [
      { outcome: "approve", to: "plan" },
      { outcome: "revise", to: "plan" },
    ];
  });
  assert.deepEqual(refused(direct), [
    ["missing-approval", "/nodes"],
    ["unapproved-writer", "/nodes/" + nodeIndex(direct, "implement") + "/assignments/0"],
    ["missing-requirements", "/nodes/" + nodeIndex(direct, "confirm")],
  ]);
});
