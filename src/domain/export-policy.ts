import { canonical } from "./canonical.ts";

export const credentialPattern =
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_\w{20,}|\bAKIA[0-9A-Z]{16}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

const credentials = new RegExp(credentialPattern.source, "g");
const privatePaths =
  /(?:\b[A-Za-z]:[\\/]|\\\\[^\\\s]+\\|\/(?:Users|home|root|var|tmp|private|mnt|opt|etc)\/)[^\s"'`)\]>]*/g;
const publicFields = [
  "runId",
  "workflowId",
  "revision",
  "teamName",
  "status",
  "startedAt",
  "durationMs",
  "roles",
  "cost",
] as const;

export type ExportItem = Readonly<{
  id: string;
  kind: string;
  digest: string;
  text: string;
}>;
export type ExportSource = Readonly<{
  runId: string;
  summary: Readonly<Record<string, unknown>>;
  items: readonly ExportItem[];
}>;
export type ManifestEntry = Readonly<{ path: string; digest: string; bytes: number }>;
export type Omission = Readonly<{ id: string; reason: "not-selected" | "private-field" }>;
export type ExportPlan = Readonly<{
  files: readonly Readonly<{ path: string; text: string }>[];
  entries: readonly ManifestEntry[];
  omissions: readonly Omission[];
  redactions: number;
  manifestDigest: string;
}>;

function redact(text: string) {
  let count = 0;
  const replace = (marker: string) => () => {
    count++;
    return marker;
  };
  const clean = text
    .replace(credentials, replace("[redacted credential]"))
    .replace(privatePaths, replace("[private path]"));
  return { clean, count };
}

function slug(kind: string) {
  const safe = kind.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  return safe.replace(/^-+|-+$/g, "") || "item";
}

function publicSummary(source: ExportSource) {
  const summary: Record<string, unknown> = {};
  const omitted: Omission[] = [];
  for (const key of Object.keys(source.summary).sort())
    if ((publicFields as readonly string[]).includes(key)) summary[key] = source.summary[key];
    else omitted.push({ id: "summary/" + key, reason: "private-field" });
  summary.runId = source.runId;
  if (!Object.hasOwn(summary, "cost")) summary.cost = "unknown";
  return { summary, omitted };
}

export function planExport(
  source: ExportSource,
  selectedIds: readonly string[],
  hash: (text: string) => string,
  byteLength: (text: string) => number,
): ExportPlan {
  const { summary, omitted } = publicSummary(source);
  const summaryText = redact(JSON.stringify(summary, null, 2) + "\n");
  const files = [{ path: "summary.json", text: summaryText.clean }];
  let redactions = summaryText.count;
  const omissions = [...omitted];
  source.items.forEach((item, index) => {
    if (!selectedIds.includes(item.id))
      return void omissions.push({ id: item.id, reason: "not-selected" });
    const { clean, count } = redact(item.text);
    redactions += count;
    const number = String(index + 1).padStart(3, "0");
    files.push({ path: "items/" + number + "-" + slug(item.kind) + ".md", text: clean });
  });
  const entries = files.map((f) => ({
    path: f.path,
    digest: hash(f.text),
    bytes: byteLength(f.text),
  }));
  const manifestDigest = hash(canonical({ runId: source.runId, entries, omissions, redactions }));
  return { files, entries, omissions, redactions, manifestDigest };
}
