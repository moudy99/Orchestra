import type {
  Diagnostic,
  ModelBinding,
  ModelChoice,
  WorkflowDocument,
} from "../domain/revision.ts";
import { compileWorkflow } from "./compile-workflow.ts";

export type AssignmentPreview = Readonly<{
  assignment: string;
  step: string;
  role: string;
  inherited: boolean;
  model: ModelChoice;
  candidates: readonly (ModelBinding | null)[];
  instructions: string;
}>;
export type Preview = Readonly<{
  publishable: boolean;
  assignments: readonly AssignmentPreview[];
  diagnostics: readonly Diagnostic[];
}>;

export function previewAssignments(
  document: WorkflowDocument,
  hash: (text: string) => string,
): Preview {
  const roles = new Map(document.roles.map((role) => [role.id, role]));
  const text = new Map(document.assets.map((asset) => [asset.id, asset.text]));
  const assignments = document.nodes.flatMap((node) =>
    node.assignments.flatMap((a): AssignmentPreview[] => {
      const role = roles.get(a.role);
      if (!role) return [];
      const model = a.model ?? role.model;
      return [
        {
          assignment: a.id,
          step: node.id,
          role: role.id,
          inherited: !a.model,
          model,
          candidates: [model.primary, ...model.fallbacks].map((slot) =>
            Object.hasOwn(document.modelSlots, slot) ? document.modelSlots[slot] : null,
          ),
          instructions: [role.prompt, ...role.skills].map((id) => text.get(id) ?? "").join("\n\n"),
        },
      ];
    }),
  );
  const compiled = compileWorkflow(document, hash);
  return {
    publishable: compiled.ok,
    assignments,
    diagnostics: compiled.ok ? [] : compiled.diagnostics,
  };
}
