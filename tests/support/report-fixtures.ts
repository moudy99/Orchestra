import { sha256 } from "../../src/adapters/artifacts/store.ts";
import type { Producer, ReportDeps } from "../../src/application/read-report.ts";
import type { Artifact, Opened } from "../../src/application/save-artifact.ts";

type Seed = Readonly<{
  projectId: string;
  runId: string;
  artifactId: string;
  visitId: string;
  assignmentId: string;
  kind: string;
  parentIds: readonly string[];
  text: string;
  producer: Producer;
}>;

const a = { instanceId: "local-a", model: "large" };
const b = { instanceId: "local-b", model: "medium" };

export const hostile = [
  "# Final report",
  "[run me](javascript:alert(1))",
  "![tracker](https://evil.example/pixel.png)",
  '<img src="https://evil.example/x" onerror="fetch(1)">',
  "[foreign](artifact:secret-q)",
].join("\n");

function producer(roleName: string, attemptId: string, actualModel: Producer["actualModel"]) {
  return { roleName, attemptId, revision: 2, head: "H3", actualModel };
}

export function seeds(): Seed[] {
  const common = { projectId: "P", runId: "R" };
  return [
    {
      ...common,
      artifactId: "plan",
      visitId: "R/2",
      assignmentId: "plan",
      kind: "plan",
      parentIds: [],
      text: "# Plan report\nSteps",
      producer: producer("Planner", "p1", a),
    },
    {
      ...common,
      artifactId: "review",
      visitId: "R/5",
      assignmentId: "review-staff",
      kind: "review",
      parentIds: ["plan"],
      text: "# Review report\nApproved",
      producer: producer("Staff reviewer", "s2", b),
    },
    {
      ...common,
      artifactId: "test",
      visitId: "R/9",
      assignmentId: "test-ux",
      kind: "test",
      parentIds: ["plan"],
      text: "# Test report\nPassed",
      producer: producer("UX", "u2", "unknown"),
    },
    {
      ...common,
      artifactId: "final",
      visitId: "R/12",
      assignmentId: "report",
      kind: "final",
      parentIds: ["review", "test"],
      text: hostile,
      producer: producer("Reporter", "f1", a),
    },
    {
      projectId: "Q",
      runId: "S",
      artifactId: "secret-q",
      visitId: "S/1",
      assignmentId: "plan",
      kind: "plan",
      parentIds: [],
      text: "Q-only private plan",
      producer: producer("Planner", "q1", a),
    },
  ];
}

export function reportFixture() {
  const artifacts = new Map<string, Artifact>();
  const blobs = new Map<string, string>();
  const producers = new Map<string, Producer>();
  const opened: string[] = [];
  let authorized = true;
  for (const seed of seeds()) {
    const { text, producer: who, ...rest } = seed;
    artifacts.set(seed.artifactId, {
      ...rest,
      filename: seed.projectId + "/" + seed.runId + "/" + seed.kind + ".md",
      structuredDigest: sha256("{}"),
      digest: sha256(text),
      byteLength: text.length,
    });
    blobs.set(seed.artifactId, text);
    producers.set(seed.artifactId, who);
  }
  const conflicts = new Set<string>();
  const failing = new Set<string>();
  let duringOpen: (() => void) | undefined;
  const deps: ReportDeps = {
    authorized: async (ctx) => authorized && ctx.projectId === "P" && ctx.actorId === "owner",
    artifact: async (projectId, id) => {
      const found = artifacts.get(id);
      return found?.projectId === projectId ? structuredClone(found) : undefined;
    },
    producer: async (artifact) => structuredClone(producers.get(artifact.artifactId)),
    open: async (artifact): Promise<Opened> => {
      opened.push(artifact.artifactId);
      duringOpen?.();
      await Promise.resolve();
      if (failing.has(artifact.artifactId)) throw new Error("storage offline");
      if (conflicts.has(artifact.artifactId)) return { status: "conflict" };
      const markdown = blobs.get(artifact.artifactId);
      return markdown === undefined
        ? { status: "missing" }
        : { status: "match", structured: "{}", markdown };
    },
    hash: sha256,
  };
  return {
    deps,
    opened,
    revoke: () => void (authorized = false),
    replace: (id: string, text: string) => void blobs.set(id, text),
    remove: (id: string) => void blobs.delete(id),
    conflict: (id: string) => void conflicts.add(id),
    fail: (id: string) => void failing.add(id),
    revokeDuringOpen: () => void (duringOpen = () => (authorized = false)),
    ledger: () => JSON.stringify([...artifacts]),
  };
}
