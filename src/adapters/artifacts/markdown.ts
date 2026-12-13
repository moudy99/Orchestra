import type { Draft } from "../../application/save-artifact.ts";
import type { Report } from "../../domain/evidence.ts";
import { sha256 } from "./store.ts";

const titles = {
  requirements: "Requirements",
  plan: "Plan",
  implementation: "Implementation",
  review: "Review",
  scores: "Scores",
  test: "Test",
  bugs: "Bug decisions",
  final: "Final",
} satisfies Record<Report["kind"], string>;

export function renderArtifact(report: Report): Draft {
  const structured = JSON.stringify(report, null, 2) + "\n";
  const body = JSON.stringify(report.payload, null, 2);
  const longest = Math.max(0, ...(body.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(Math.max(3, longest + 1));
  const parents = report.parentDigests.map((p) => "`" + p.id + "`").join(", ") || "none";
  const markdown = [
    "# " + titles[report.kind] + " report",
    "",
    "- Run: `" + report.runId + "`",
    "- Visit: `" + report.visitId + "`",
    "- Assignment: `" + report.assignmentId + "`",
    "- Attempt: `" + report.attemptId + "`",
    "- Head: `" + report.head + "`",
    "- Parents: " + parents,
    "",
    fence + "json",
    body,
    fence,
    "",
  ].join("\n");
  return {
    runId: report.runId,
    visitId: report.visitId,
    assignmentId: report.assignmentId,
    kind: report.kind,
    parentIds: report.parentDigests.map((p) => p.id),
    filename: report.kind + ".md",
    structured,
    markdown,
    structuredDigest: sha256(structured),
    digest: sha256(markdown),
    byteLength: Buffer.byteLength(markdown, "utf8"),
  };
}
