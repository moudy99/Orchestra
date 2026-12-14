import assert from "node:assert/strict";
import test from "node:test";
import { decodeWorkflow } from "../src/adapters/contracts/workflow.ts";
import { compareWithV1 } from "../src/adapters/migrate-team.ts";
import { parseTeam } from "../src/adapters/team-schema.ts";
import { fullTeam } from "../src/adapters/template.ts";
import { compileWorkflow } from "../src/application/compile-workflow.ts";
import {
  duplicateWorkflow,
  installStarter,
  publishRevision,
  readRevision,
  starterId,
  type LibraryResult,
} from "../src/application/library.ts";
import { freezeRevision, type WorkflowDocument } from "../src/domain/revision.ts";
import v1 from "../templates/full-team.json" with { type: "json" };
import { edit, hash, libraryStore, node, nodeIndex, starter } from "./support/workflows.ts";

const ctx = { projectId: "P", actorId: "U" };
const secret = "sk-test-secret-0001";

function digest(document: WorkflowDocument) {
  const frozen = freezeRevision(document, hash);
  assert.ok(frozen.ok);
  return frozen.revision.executionDigest;
}

function published(result: LibraryResult) {
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}

function moveTwo(document: WorkflowDocument) {
  return edit(document, (d) => {
    d.layout.score = { x: 400, y: 40 };
    d.layout.validate = { x: -20, y: 900 };
  });
}

async function copyOfStarter() {
  const library = libraryStore();
  published(await installStarter(library.deps, ctx, "Full Team", starter()));
  const copy = published(await duplicateWorkflow(library.deps, ctx, starterId, "My team"));
  const first = await readRevision(library.deps, ctx, copy.entry.workflowId, 1);
  assert.ok(first);
  return { library, workflowId: copy.entry.workflowId, first };
}

test("the migrated starter decodes, compiles and matches the v1 template", () => {
  const document = starter();
  const decoded = decodeWorkflow(JSON.parse(JSON.stringify(document)));
  assert.ok(decoded.ok);
  const compiled = compileWorkflow(decoded.document, hash);
  assert.ok(compiled.ok);
  assert.deepEqual(compareWithV1(decoded.document, compiled.graph, fullTeam), []);
  assert.equal(parseTeam(v1).id, "full-team");
  assert.deepEqual(
    node(document, "score").assignments.map((a) => a.role),
    node(document, "validate").assignments.map((a) => a.role),
  );
});

test("US1: an assignment override and a layout move give one override and keep layout identity", async () => {
  const { library, workflowId, first } = await copyOfStarter();
  const moved = moveTwo(first.document);
  const layoutOnly = published(
    await publishRevision(library.deps, ctx, { workflowId, expectedParent: 1, document: moved }),
  );
  const second = await readRevision(library.deps, ctx, workflowId, layoutOnly.revision);
  assert.equal(second?.executionDigest, first.executionDigest);
  assert.equal(second?.parent, 1);

  const override = { primary: "alternate", fallbacks: ["reasoning"] };
  const changed = edit(moved, (d) => (node(d, "validate").assignments[0].model = override));
  const third = published(
    await publishRevision(library.deps, ctx, { workflowId, expectedParent: 2, document: changed }),
  );
  const frozen = freezeRevision(changed, hash);
  assert.ok(frozen.ok);
  const overrides = Object.entries(frozen.revision.assignments).filter(([, a]) => a.override);
  assert.deepEqual(
    overrides.map(([id]) => id),
    ["validate-staff"],
  );
  assert.deepEqual(
    frozen.revision.assignments["score-staff"].model,
    frozen.revision.roles.staff.model,
  );
  const stored = await readRevision(library.deps, ctx, workflowId, third.revision);
  assert.notEqual(stored?.executionDigest, first.executionDigest);
  assert.deepEqual(stored?.graph.bindings["validate-staff"], override);
  const original = await readRevision(library.deps, ctx, starterId, 1);
  assert.equal(original?.executionDigest, first.executionDigest);
  assert.deepEqual(await readRevision(library.deps, ctx, workflowId, 1), first);
});

function invalidImports() {
  const base = starter();
  const duplicate = edit(base, (d) => d.nodes.push({ ...node(d, "report"), label: "Copy" }));
  const missingSkill = edit(base, (d) => {
    d.roles[d.roles.findIndex((r) => r.id === "staff")].skills.push("staff/skills/" + secret);
  });
  const unknownSchema = { ...base, schemaVersion: 3 };
  return { duplicate, missingSkill, unknownSchema };
}

for (const round of [1, 2]) {
  test(
    "US2 round " + round + ": an invalid import cannot replace the runnable revision",
    async () => {
      const { library, workflowId, first } = await copyOfStarter();
      const before = library.snapshot(ctx.projectId);
      const { duplicate, missingSkill, unknownSchema } = invalidImports();

      const schema = decodeWorkflow(JSON.parse(JSON.stringify(unknownSchema)));
      assert.deepEqual(schema.ok ? [] : schema.diagnostics.map((d) => [d.code, d.path]), [
        ["unsupported-schema", "/schemaVersion"],
      ]);

      const staff = starter().roles.findIndex((r) => r.id === "staff");
      const cases = [
        [
          duplicate,
          [
            ["duplicate-id", "/nodes/9/id"],
            ["duplicate-id", "/nodes/9/assignments/0/id"],
          ],
        ],
        [missingSkill, [["missing-asset", "/roles/" + staff + "/skills/2"]]],
      ] as const;
      for (const [document, expected] of cases) {
        const decoded = decodeWorkflow(JSON.parse(JSON.stringify(document)));
        assert.ok(decoded.ok);
        const result = await publishRevision(library.deps, ctx, {
          workflowId,
          expectedParent: 1,
          document: decoded.document,
        });
        assert.equal(result.ok, false);
        assert.equal(!result.ok && result.reason, "invalid");
        const found = !result.ok ? (result.diagnostics ?? []).map((d) => [d.code, d.path]) : [];
        assert.deepEqual(found, expected);
        assert.ok(!JSON.stringify(result).includes(secret));
      }
      assert.equal(library.snapshot(ctx.projectId), before);
      const runnable = await readRevision(library.deps, ctx, workflowId, 1);
      assert.deepEqual(runnable, first);
      assert.ok(compileWorkflow(runnable.document, hash).ok);
    },
  );
}

test("US2: unsafe paths and unknown schemas are refused even without the decoder", async () => {
  const { library, workflowId } = await copyOfStarter();
  const before = library.snapshot(ctx.projectId);
  const paths = [
    "../" + secret,
    "C:/Windows/x.md",
    "/etc/passwd",
    "agents/CON.md",
    "agents/x./a.md",
  ];
  const cases: [WorkflowDocument, string, string][] = paths.map((path) => [
    edit(starter(), (d) => (d.assets[0].path = path)),
    "unsafe-path",
    "/assets/0/path",
  ]);
  cases.push(
    [
      edit(starter(), (d) => (d.assets[1].path = d.assets[0].path)),
      "ambiguous-path",
      "/assets/1/path",
    ],
    [
      edit(starter(), (d) => (d.assets[1].path = d.assets[0].path.toUpperCase())),
      "ambiguous-path",
      "/assets/1/path",
    ],
    [
      { ...starter(), schemaVersion: 3 } as unknown as WorkflowDocument,
      "unsupported-schema",
      "/schemaVersion",
    ],
  );
  for (const [document, code, path] of cases) {
    const result = await publishRevision(library.deps, ctx, {
      workflowId,
      expectedParent: 1,
      document,
    });
    assert.deepEqual(result.ok ? [] : result.diagnostics?.map((d) => [d.code, d.path]), [
      [code, path],
    ]);
    assert.ok(!JSON.stringify(result).includes(secret));
  }
  assert.equal(library.snapshot(ctx.projectId), before);
});

test("US2: the decoder refuses executable conditions and keeps prompt bytes exact", () => {
  const expression = edit(starter(), (d) =>
    Object.assign(node(d, "score").edges[0], { when: "score > 5" }),
  );
  const outcome = edit(starter(), (d) => (node(d, "score").edges[0].outcome = "score>5"));
  const score = "/nodes/" + nodeIndex(expression, "score") + "/edges/0";
  for (const [input, path] of [
    [expression, score + "/when"],
    [outcome, score + "/outcome"],
  ] as const) {
    const decoded = decodeWorkflow(JSON.parse(JSON.stringify(input)));
    assert.deepEqual(decoded.ok ? [] : decoded.diagnostics.map((d) => [d.code, d.path]), [
      ["invalid-field", path],
    ]);
  }
  const indented = edit(starter(), (d) => (d.assets[0].text = "    " + d.assets[0].text));
  const decoded = decodeWorkflow(JSON.parse(JSON.stringify(indented)));
  assert.ok(decoded.ok);
  assert.equal(decoded.document.assets[0].text, indented.assets[0].text);
  assert.notEqual(digest(decoded.document), digest(starter()));
  const blank = decodeWorkflow(
    JSON.parse(JSON.stringify(edit(starter(), (d) => (d.assets[0].text = " \n ")))),
  );
  assert.deepEqual(blank.ok ? [] : blank.diagnostics.map((d) => d.path), ["/assets/0/text"]);
});

test("US2: a repeated input is refused at the second port", () => {
  const document = edit(starter(), (d) => {
    const inputs = node(d, "validate").assignments[0].inputs;
    inputs.push({ ...inputs[0] });
  });
  const frozen = freezeRevision(document, hash);
  assert.deepEqual(frozen.ok ? [] : frozen.diagnostics.map((d) => [d.code, d.path]), [
    ["duplicate-id", "/nodes/" + nodeIndex(document, "validate") + "/assignments/0/inputs/1"],
  ]);
});

test("the v1 comparison notices an overridden binding or a changed input", () => {
  const changes = [
    (d: ReturnType<typeof starter>) =>
      (node(d, "validate").assignments[0].model = { primary: "alternate", fallbacks: [] }),
    (d: ReturnType<typeof starter>) => (node(d, "validate").assignments[0].inputs = []),
  ];
  for (const change of changes) {
    const document = edit(starter(), change);
    const compiled = compileWorkflow(document, hash);
    assert.ok(compiled.ok);
    assert.deepEqual(compareWithV1(document, compiled.graph, fullTeam), ["nodes/validate"]);
  }
});

function reorderKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reorderKeys);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .reverse()
        .map(([k, v]) => [k, reorderKeys(v)]),
    );
  return value;
}

for (const round of ["fresh", "repeat"]) {
  test("US3 " + round + ": only semantic edits change the execution digest", () => {
    const copy = starter();
    const original = digest(copy);
    const translated = edit(copy, (d) => {
      d.nodes.forEach((n) => (n.label = "Étape " + n.id));
      d.roles.forEach((r) => (r.name = "Rôle " + r.id));
      d.nodes.reverse();
      d.roles.reverse();
    });
    assert.equal(digest(reorderKeys(translated) as WorkflowDocument), original);
    assert.equal(digest(moveTwo(copy)), original);

    const staff = (d: ReturnType<typeof starter>) => d.roles.find((r) => r.id === "staff")!;
    const edits = [
      edit(copy, (d) => (d.assets.find((a) => a.id === "staff/system")!.text += "\nBe brief.")),
      edit(copy, (d) => staff(d).skills.reverse()),
      edit(
        copy,
        (d) => (node(d, "score").edges.find((e) => e.outcome === "fix")!.to = "implement"),
      ),
      edit(
        copy,
        (d) => (node(d, "score").edges.find((e) => e.outcome === "fix")!.repeat = "bugFixes"),
      ),
    ];
    const digests = edits.map(digest);
    assert.equal(new Set([original, ...digests]).size, edits.length + 1);
  });
}

test("SC-010: a published revision and a refusal reopen with the same subject and outcome", async () => {
  const { library, workflowId, first } = await copyOfStarter();
  const document = moveTwo(first.document);
  const result = published(
    await publishRevision(library.deps, ctx, { workflowId, expectedParent: 1, document }),
  );
  const reopened = await readRevision(library.deps, ctx, workflowId, result.revision);
  assert.deepEqual(
    [reopened?.workflowId, reopened?.revision, reopened?.executionDigest],
    [workflowId, 2, first.executionDigest],
  );
  const replay = published(
    await publishRevision(library.deps, ctx, { workflowId, expectedParent: 1, document }),
  );
  assert.deepEqual([replay.revision, replay.replayed], [2, true]);
  assert.equal(library.version(ctx.projectId), 3);

  const { missingSkill } = invalidImports();
  const refusals = [1, 2].map(() => compileWorkflow(missingSkill, hash));
  assert.deepEqual(refusals[0], refusals[1]);
  assert.equal(
    await readRevision(library.deps, { ...ctx, projectId: "Q" }, workflowId, 1),
    undefined,
  );
});
