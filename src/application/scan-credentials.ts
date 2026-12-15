import { credentialPattern } from "../domain/export-policy.ts";
import type { Diagnostic, WorkflowDocument } from "../domain/revision.ts";

const message = "This text appears to contain a credential.";

function fault(path: string): Diagnostic {
  return { code: "credential-material", path, message };
}

/**
 * Refuses credential-like text in everything a person or an agent reads: prompt and skill bodies,
 * role names and step labels. Callers pass their own path prefix so each surface keeps its shape.
 */
export function scanCredentials(document: WorkflowDocument, prefix = ""): Diagnostic[] {
  const found = document.assets.flatMap((asset, i) =>
    credentialPattern.test(asset.text) ? [fault(prefix + "/assets/" + i)] : [],
  );
  const roles = document.roles.flatMap((role, i) =>
    credentialPattern.test(role.name) ? [fault(prefix + "/roles/" + i + "/name")] : [],
  );
  const nodes = document.nodes.flatMap((node, i) =>
    credentialPattern.test(node.label) ? [fault(prefix + "/nodes/" + i + "/label")] : [],
  );
  return [...found, ...roles, ...nodes];
}
