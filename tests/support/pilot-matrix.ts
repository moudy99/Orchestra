import { sha256 } from "../../src/adapters/artifacts/store.ts";
import {
  requiredCases,
  type CaseResult,
  type EvidenceRecord,
  type Pairing,
  type Qualification,
} from "../../scripts/qualify-release.ts";

export const pilotPairing: Pairing = {
  candidateDigest: sha256("orchestra-1.0.0-signed"),
  desktopBuild: "0.9.4",
  serverBuild: "0.9.4",
};

export function pilotMatrix(pairing: Pairing = pilotPairing) {
  const store = new Map<string, EvidenceRecord>();
  const caseResults: CaseResult[] = requiredCases.map((caseId) => {
    const evidenceRef = "evidence/" + caseId + ".json";
    const evidenceDigest = sha256(caseId + " observed on " + JSON.stringify(pairing));
    store.set(evidenceRef, {
      ...pairing,
      caseId,
      verdict: "pass",
      provenance: "live",
      digest: evidenceDigest,
    });
    return {
      ...pairing,
      caseId,
      verdict: "pass",
      provenance: "live",
      evidenceRef,
      evidenceDigest,
      destructive: false,
      recoveryOwner: null,
    };
  });
  const qualification: Qualification = {
    ...pairing,
    owner: "release-maintainer",
    caseResults,
    evidenceRefs: caseResults.map((r) => r.evidenceRef),
    limitations: ["Single authorized Windows user in one local T3 Code project"],
    approvals: { access: true, spending: true, workspace: true, rollback: true },
    rollbackPlan: "docs/RELEASE_QUALIFICATION.md#rollback",
    cleanupVerified: true,
  };
  return { qualification, evidence: (ref: string) => store.get(ref), store };
}

export function withCase(
  qualification: Qualification,
  caseId: string,
  change: Partial<CaseResult> | null,
): Qualification {
  const others = qualification.caseResults.filter((r) => r.caseId !== caseId);
  const target = qualification.caseResults.filter((r) => r.caseId === caseId);
  const changed = change === null ? [] : target.map((r) => ({ ...r, ...change }));
  const caseResults = [...others, ...changed];
  return { ...qualification, caseResults };
}
