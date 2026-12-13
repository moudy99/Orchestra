export type Draft = Readonly<{
  runId: string;
  visitId: string;
  assignmentId: string;
  kind: string;
  parentIds: readonly string[];
  filename: string;
  structured: string;
  markdown: string;
  structuredDigest: string;
  digest: string;
  byteLength: number;
}>;
export type Artifact = Readonly<
  Omit<Draft, "structured" | "markdown"> & { projectId: string; artifactId: string }
>;
export type Opened =
  | Readonly<{ status: "match"; structured: string; markdown: string }>
  | Readonly<{ status: "missing" | "conflict" }>;

export type Ledger = {
  intent(projectId: string, runId: string, visitId: string, kind: string): Artifact | undefined;
  reserve(intent: Artifact): void;
  linked(projectId: string, artifactId: string): Artifact | undefined;
  link(artifact: Artifact): void;
  pending(projectId: string): Artifact[];
};
export type Blobs = {
  open(artifact: Artifact): Promise<Opened>;
  save(
    artifact: Artifact,
    files: Pick<Draft, "structured" | "markdown">,
  ): Promise<"saved" | "conflict" | "integrity">;
};
export type ArtifactDeps = Readonly<{ ledger: Ledger; blobs: Blobs; newId: () => string }>;

export type Saved =
  | Readonly<{ ok: true; artifact: Artifact; status: "linked" | "existing" }>
  | Readonly<{ ok: false; reason: "conflict" | "integrity" }>;

export async function saveArtifact(
  deps: ArtifactDeps,
  projectId: string,
  draft: Draft,
): Promise<Saved> {
  const { ledger, blobs } = deps;
  const prior = ledger.intent(projectId, draft.runId, draft.visitId, draft.kind);
  if (prior && (prior.digest !== draft.digest || prior.structuredDigest !== draft.structuredDigest))
    return { ok: false, reason: "conflict" };
  const artifact = prior ?? reserve(deps, projectId, draft);
  const linked = ledger.linked(projectId, artifact.artifactId) !== undefined;
  const opened = await blobs.open(artifact);
  if (opened.status === "conflict") return { ok: false, reason: "conflict" };
  if (opened.status === "missing") {
    const saved = await blobs.save(artifact, draft);
    if (saved !== "saved") return { ok: false, reason: saved };
  }
  if (linked) return { ok: true, artifact, status: "existing" };
  ledger.link(artifact);
  return { ok: true, artifact, status: "linked" };
}

function reserve(deps: ArtifactDeps, projectId: string, draft: Draft): Artifact {
  const { structured, markdown, ...fields } = draft;
  const artifact = { ...fields, projectId, artifactId: deps.newId() };
  deps.ledger.reserve(artifact);
  return artifact;
}

export async function recoverArtifacts(deps: ArtifactDeps, projectId: string) {
  const result = { linked: [] as string[], conflict: [] as string[], missing: [] as string[] };
  for (const artifact of deps.ledger.pending(projectId)) {
    const opened = await deps.blobs.open(artifact);
    if (opened.status === "match") {
      deps.ledger.link(artifact);
      result.linked.push(artifact.artifactId);
    } else result[opened.status].push(artifact.artifactId);
  }
  return result;
}

export async function openArtifact(
  deps: ArtifactDeps,
  projectId: string,
  artifactId: string,
): Promise<
  | Readonly<{ ok: true; artifact: Artifact; markdown: string; structured: string }>
  | Readonly<{ ok: false; reason: "not-found" | "integrity" }>
> {
  const artifact = deps.ledger.linked(projectId, artifactId);
  if (!artifact) return { ok: false, reason: "not-found" };
  const opened = await deps.blobs.open(artifact);
  if (opened.status !== "match") return { ok: false, reason: "integrity" };
  return { ok: true, artifact, markdown: opened.markdown, structured: opened.structured };
}
