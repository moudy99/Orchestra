import { canonical } from "./canonical.ts";

export const credentialPattern =
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_\w{20,}|\bAKIA[0-9A-Z]{16}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/;

const pemBlocks =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g;
const tokens = new RegExp(credentialPattern.source.replace(/\|-----BEGIN.*$/, ""), "g");
const root = String.raw`(?:\b[A-Za-z]:[\\/]|\\\\[^\\\s]+\\|\/(?:Users|home|root|var|tmp|private|mnt|opt|etc)\/)`;
const quotedPaths = new RegExp("([\"'`])" + root + "[^\"'`\\n]*\\1", "g");
const bare = String.raw`[^\s"'` + "`" + String.raw`)\]>]*`;
const unquotedPaths = new RegExp(
  root + bare + String.raw`(?:[ \t]+` + bare + String.raw`[\\/]` + bare + ")*",
  "g",
);
const publicFields: Readonly<Record<string, (value: unknown) => boolean>> = {
  workflowId: (v) => typeof v === "string",
  revision: Number.isSafeInteger,
  teamName: (v) => typeof v === "string",
  status: (v) => typeof v === "string",
  startedAt: Number.isSafeInteger,
  durationMs: (v) => v === null || Number.isSafeInteger(v),
  roles: (v) => Array.isArray(v) && v.every((r) => typeof r === "string"),
  cost: (v) => v === "unknown" || (typeof v === "number" && Number.isFinite(v) && v >= 0),
};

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
export type Omission = Readonly<{
  id: string;
  reason: "not-selected" | "private-field" | "invalid-field";
}>;
export type ExportPlan = Readonly<{
  files: readonly Readonly<{ path: string; text: string }>[];
  entries: readonly ManifestEntry[];
  omissions: readonly Omission[];
  redactions: number;
  manifestDigest: string;
}>;

function redact(text: string) {
  let count = 0;
  const marker = (label: string) => (_match: string, quote: unknown) => {
    count++;
    return typeof quote === "string" ? quote + label + quote : label;
  };
  const clean = text
    .replace(pemBlocks, marker("[redacted credential]"))
    .replace(tokens, marker("[redacted credential]"))
    .replace(quotedPaths, marker("[private path]"))
    .replace(unquotedPaths, marker("[private path]"));
  return { clean, count };
}

function redactValue(value: unknown): { value: unknown; count: number } {
  if (typeof value === "string") {
    const { clean, count } = redact(value);
    return { value: clean, count };
  }
  if (!Array.isArray(value)) return { value, count: 0 };
  const parts = value.map(redactValue);
  return { value: parts.map((p) => p.value), count: parts.reduce((n, p) => n + p.count, 0) };
}

function slug(kind: string) {
  const safe = kind.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  return safe.replace(/^-+|-+$/g, "") || "item";
}

function publicSummary(source: ExportSource) {
  const summary: Record<string, unknown> = { runId: source.runId, cost: "unknown" };
  const omitted: Omission[] = [];
  let count = 0;
  for (const key of Object.keys(source.summary).sort()) {
    if (key === "runId") continue;
    const id = "summary/" + key;
    const valid = Object.hasOwn(publicFields, key) ? publicFields[key] : undefined;
    if (!valid) omitted.push({ id, reason: "private-field" });
    else if (!valid(source.summary[key])) omitted.push({ id, reason: "invalid-field" });
    else {
      const redacted = redactValue(source.summary[key]);
      summary[key] = redacted.value;
      count += redacted.count;
    }
  }
  return { summary, omitted, count };
}

export function planExport(
  source: ExportSource,
  selectedIds: readonly string[],
  hash: (text: string) => string,
  byteLength: (text: string) => number,
): ExportPlan {
  const { summary, omitted, count } = publicSummary(source);
  const files = [{ path: "summary.json", text: JSON.stringify(summary, null, 2) + "\n" }];
  let redactions = count;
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
