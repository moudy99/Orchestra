import { Buffer } from "node:buffer";
import type { Draft, Artifact } from "../../application/save-artifact.ts";
import type { FinalIndex, Proof } from "../../domain/completion.ts";
import { handoffReader } from "./read.ts";
import { sha256 } from "./store.ts";

function code(text: string): string {
  const flat = text.replace(/\s+/g, " ");
  const longest = Math.max(0, ...(flat.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const pad = /^`|`$/.test(flat) ? " " : "";
  return fence + pad + flat + pad + fence;
}

function section(title: string, lines: readonly string[]): string[] {
  return ["## " + title, "", ...(lines.length ? lines.map((l) => "- " + l) : ["- none"]), ""];
}

function markdown(index: FinalIndex): string {
  const usage = index.usage
    ? `${index.usage.inputTokens} input and ${index.usage.outputTokens} output tokens`
    : "unknown, not reported by the host";
  const { fixed, rejected } = index.issues;
  return [
    "# Final report",
    "",
    "Run " + code(index.runId) + " at head " + code(index.head) + ".",
    "",
    ...section("Commits", index.commits.map(code)),
    ...section(
      "Criteria",
      index.criterionOutcomes.map((c) => code(c.id) + " " + c.outcome),
    ),
    ...section(
      "Evidence",
      index.artifacts.map((a) => code(a.id) + " " + code(a.digest)),
    ),
    ...section(
      "Fixed issues",
      fixed.map((i) => code(i.id) + " rechecked by " + code(i.recheckId)),
    ),
    ...section(
      "Rejected bugs",
      rejected.map((i) => code(i.id) + " " + code(i.rationale)),
    ),
    ...section("Advisories", index.advisories.map(code)),
    ...section(
      "Model switches",
      index.switches.map(
        (s) =>
          code(s.assignmentId) + " " + code(s.from) + " to " + code(s.to) + " " + code(s.reason),
      ),
    ),
    ...section("Usage", [usage]),
    ...section("Limitations", index.limitations.map(code)),
  ].join("\n");
}

export function renderFinal(index: FinalIndex): Draft {
  const structured = JSON.stringify(index, null, 2) + "\n";
  const text = markdown(index);
  return {
    runId: index.runId,
    visitId: "final-" + index.head,
    assignmentId: "reporter",
    kind: "final",
    parentIds: index.artifacts.map((a) => a.id),
    filename: "final.md",
    structured,
    markdown: text,
    structuredDigest: sha256(structured),
    digest: sha256(text),
    byteLength: Buffer.byteLength(text, "utf8"),
  };
}

export function finalAvailability(
  root: string,
  linked: (projectId: string, artifactId: string) => Artifact | undefined,
): (projectId: string, proof: Proof) => Promise<boolean> {
  const read = handoffReader(root);
  return async (projectId, proof) => {
    const artifact = linked(projectId, proof.id);
    if (artifact?.digest !== proof.digest) return false;
    return (await read(artifact)).status === "ok";
  };
}
