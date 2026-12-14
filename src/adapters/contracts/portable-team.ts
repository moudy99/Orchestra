import { z } from "zod";
import {
  checkPackage,
  maxPackageBytes,
  maxTeamName,
  type PortableTeam,
} from "../../application/exchange-workflow.ts";
import type { Diagnostic } from "../../domain/revision.ts";
import { sha256 } from "../artifacts/store.ts";
import { decodeWorkflow, fieldDiagnostics } from "./workflow.ts";

const permission = z.enum(["read-only", "isolated-test", "edit-and-commit"]);
const schema = z.strictObject({
  format: z.literal("orchestra-team"),
  schemaVersion: z.literal(1),
  name: z.string().trim().min(1).max(maxTeamName),
  workflow: z.unknown(),
  assetDigests: z.record(z.string().max(320), z.string().regex(/^sha256:[a-f0-9]{64}$/)),
  requiredCapabilities: z.array(permission).max(3),
});

export type DecodedTeam =
  | Readonly<{ ok: true; team: PortableTeam }>
  | Readonly<{ ok: false; diagnostics: readonly Diagnostic[] }>;

function refuse(code: string, path: string, message: string): DecodedTeam {
  return { ok: false, diagnostics: [{ code, path, message }] };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function decodePortableTeam(text: string): DecodedTeam {
  if (Buffer.byteLength(text, "utf8") > maxPackageBytes)
    return refuse("too-large", "", "The package exceeds 1 MiB.");
  const input = parse(text);
  if (!input || typeof input !== "object")
    return refuse("invalid-json", "", "The package is not a JSON object.");
  const { format, schemaVersion } = input as Record<string, unknown>;
  if (format !== "orchestra-team" || schemaVersion !== 1)
    return refuse(
      "unsupported-schema",
      "/schemaVersion",
      "Only team package version 1 is supported.",
    );
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, diagnostics: fieldDiagnostics(schema, parsed.error) };
  const workflow = decodeWorkflow(parsed.data.workflow);
  if (!workflow.ok)
    return {
      ok: false,
      diagnostics: workflow.diagnostics.map((d) => ({ ...d, path: "/workflow" + d.path })),
    };
  const team = { ...parsed.data, workflow: workflow.document };
  const found = checkPackage(team, sha256);
  return found.length ? { ok: false, diagnostics: found } : { ok: true, team };
}
