export const ownerCapabilities = [
  "transactions",
  "conditional-writes",
  "ordered-scan",
  "restart",
  "contention",
  "cross-run-lease",
  "actor-identity",
  "dispatch-lookup",
  "cancellation",
] as const;
export type OwnerCapability = (typeof ownerCapabilities)[number];
export type Owner = "t3" | "local";
export type OwnerProof = Readonly<{
  hostBuild: string;
  serverBuild: string;
  owner: Owner;
  ownerVersion: string;
  capabilities: Readonly<Partial<Record<OwnerCapability, boolean>>>;
}>;
export type OwnerVerdict = Readonly<{
  owner: Owner;
  verdict: "supported" | "unsupported" | "inconclusive";
  missing: readonly OwnerCapability[];
}>;
export type OwnerSelection =
  | Readonly<{ live: true; owner: Owner; ownerVersion: string }>
  | Readonly<{ live: false; verdicts: readonly OwnerVerdict[] }>;

export function judgeOwner(proof: OwnerProof): OwnerVerdict {
  const { owner, capabilities } = proof;
  const identified = [proof.hostBuild, proof.serverBuild, proof.ownerVersion].every(
    (build) => build.trim() !== "",
  );
  if (!identified) return { owner, verdict: "inconclusive", missing: ownerCapabilities };
  const failed = ownerCapabilities.filter((name) => capabilities[name] === false);
  if (failed.length) return { owner, verdict: "unsupported", missing: failed };
  const unproved = ownerCapabilities.filter((name) => capabilities[name] !== true);
  if (unproved.length) return { owner, verdict: "inconclusive", missing: unproved };
  return { owner, verdict: "supported", missing: [] };
}

export function selectOwner(proofs: readonly OwnerProof[]): OwnerSelection {
  const verdicts = proofs.map(judgeOwner);
  for (const owner of ["t3", "local"] as const) {
    const index = verdicts.findIndex((v) => v.owner === owner && v.verdict === "supported");
    if (index >= 0) return { live: true, owner, ownerVersion: proofs[index].ownerVersion };
  }
  return { live: false, verdicts };
}
