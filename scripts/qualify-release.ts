export const requiredCases: readonly string[] = Array.from(
  { length: 25 },
  (_, i) => "A" + String(i + 1).padStart(2, "0"),
);

export type Pairing = Readonly<{
  candidateDigest: string;
  desktopBuild: string;
  serverBuild: string;
}>;
export type CaseVerdict = "pass" | "fail" | "incompatible" | "untested";
export type CaseResult = Pairing &
  Readonly<{
    caseId: string;
    verdict: CaseVerdict;
    provenance: "live" | "simulated";
    evidenceRef: string;
    evidenceDigest: string;
    destructive: boolean;
    recoveryOwner: string | null;
  }>;
export type Approvals = Readonly<{
  access: boolean;
  spending: boolean;
  workspace: boolean;
  rollback: boolean;
}>;
export type Qualification = Pairing &
  Readonly<{
    owner: string;
    caseResults: readonly CaseResult[];
    evidenceRefs: readonly string[];
    limitations: readonly string[];
    approvals: Approvals;
    rollbackPlan: string | null;
    cleanupVerified: boolean;
  }>;
export type FailureReason =
  | "destructive-regression"
  | "missing"
  | "stale"
  | "conflicting"
  | "fail"
  | "incompatible"
  | "untested"
  | "simulated"
  | "unverified-evidence"
  | "unknown-case"
  | "missing-owner"
  | "missing-approval"
  | "missing-rollback"
  | "missing-cleanup";
export type Failure = Readonly<{
  caseId: string | null;
  reason: FailureReason;
  detail: string | null;
  recoveryOwner: string;
}>;
export type ReleaseDecision = Readonly<{
  pairing: Pairing;
  decision: "qualified" | "incompatible" | "unqualified";
  failures: readonly Failure[];
  limitations: readonly string[];
}>;
export type EvidenceStore = (evidenceRef: string) => string | undefined;

export function samePairing(a: Pairing, b: Pairing) {
  return (
    a.candidateDigest === b.candidateDigest &&
    a.desktopBuild === b.desktopBuild &&
    a.serverBuild === b.serverBuild
  );
}

function caseFailure(
  q: Qualification,
  results: readonly CaseResult[],
  evidence: EvidenceStore,
): Pick<Failure, "reason" | "recoveryOwner"> | undefined {
  if (!results.length) return { reason: "missing", recoveryOwner: q.owner };
  const current = results.filter((r) => samePairing(r, q));
  if (!current.length) return { reason: "stale", recoveryOwner: q.owner };
  const result = current[0];
  const recoveryOwner = result.recoveryOwner ?? q.owner;
  if (current.some((r) => r.destructive))
    return { reason: "destructive-regression", recoveryOwner };
  if (current.length > 1) return { reason: "conflicting", recoveryOwner };
  if (result.verdict !== "pass") return { reason: result.verdict, recoveryOwner };
  if (result.provenance !== "live") return { reason: "simulated", recoveryOwner };
  const linked = q.evidenceRefs.includes(result.evidenceRef);
  if (!linked || evidence(result.evidenceRef) !== result.evidenceDigest)
    return { reason: "unverified-evidence", recoveryOwner };
  return undefined;
}

function pairingFailures(q: Qualification): Failure[] {
  const owner = q.owner.trim() ? q.owner : "release maintainer";
  const failure = (reason: FailureReason, detail: string | null = null): Failure => ({
    caseId: null,
    reason,
    detail,
    recoveryOwner: owner,
  });
  const failures: Failure[] = [];
  if (!q.owner.trim()) failures.push(failure("missing-owner"));
  for (const [approval, granted] of Object.entries(q.approvals))
    if (!granted) failures.push(failure("missing-approval", approval));
  if (!q.rollbackPlan?.trim()) failures.push(failure("missing-rollback"));
  if (!q.cleanupVerified) failures.push(failure("missing-cleanup"));
  const unknown = new Set(
    q.caseResults.map((r) => r.caseId).filter((id) => !requiredCases.includes(id)),
  );
  for (const caseId of [...unknown].sort()) failures.push({ ...failure("unknown-case"), caseId });
  return failures;
}

function verdictOf(failures: readonly Failure[]): ReleaseDecision["decision"] {
  if (!failures.length) return "qualified";
  return failures.every((f) => f.reason === "incompatible") ? "incompatible" : "unqualified";
}

export function decide(q: Qualification, evidence: EvidenceStore): ReleaseDecision {
  const failures: Failure[] = [];
  for (const caseId of requiredCases) {
    const results = q.caseResults.filter((r) => r.caseId === caseId);
    const failed = caseFailure(q, results, evidence);
    if (failed) failures.push({ caseId, detail: null, ...failed });
  }
  failures.sort(
    (a, b) =>
      Number(b.reason === "destructive-regression") - Number(a.reason === "destructive-regression"),
  );
  failures.push(...pairingFailures(q));
  const { candidateDigest, desktopBuild, serverBuild } = q;
  return {
    pairing: { candidateDigest, desktopBuild, serverBuild },
    decision: verdictOf(failures),
    failures,
    limitations: [...q.limitations],
  };
}

export function verdictFor(decisions: readonly ReleaseDecision[], pairing: Pairing) {
  return decisions.filter((d) => samePairing(d.pairing, pairing)).at(-1);
}
