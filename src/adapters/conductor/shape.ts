import type { Runtime } from "../t3/runtime.ts";

export type Shape =
  | Readonly<{ type: "string" | "number" | "boolean" }>
  | Readonly<{ type: "struct"; fields: Readonly<Record<string, Shape>> }>
  | Readonly<{ type: "array"; item: Shape }>
  | Readonly<{ type: "literals"; values: readonly string[] }>
  | Readonly<{ type: "record"; value: Shape }>
  | Readonly<{ type: "optional"; inner: Shape }>;

export const shapes: Runtime["Schema"] = {
  String: { type: "string" },
  Number: { type: "number" },
  Boolean: { type: "boolean" },
  Struct: (fields) => ({ type: "struct", fields }),
  Array: (item) => ({ type: "array", item }),
  Literals: (values) => ({ type: "literals", values }),
  Record: (_key, value) => ({ type: "record", value }),
  optional: (inner) => ({ type: "optional", inner }),
};

const samples: Readonly<Record<string, string>> = {
  string: '"<text>"',
  number: "0",
  boolean: "true",
};

function describeStruct(fields: Readonly<Record<string, Shape>>, indent: string) {
  const inner = indent + "  ";
  const lines = Object.entries(fields).map(([key, field]) => {
    const optional = field.type === "optional";
    const note = optional ? "   (optional, may be left out)" : "";
    return inner + JSON.stringify(key) + ": " + describeShape(field, inner) + "," + note;
  });
  return "{\n" + lines.join("\n") + "\n" + indent + "}";
}

export function describeShape(shape: Shape, indent = ""): string {
  switch (shape.type) {
    case "struct":
      return describeStruct(shape.fields, indent);
    case "array":
      return "[ " + describeShape(shape.item, indent) + ", ... ]";
    case "literals":
      return shape.values.map((value) => JSON.stringify(value)).join(" | ");
    case "record":
      return '{ "<key>": ' + describeShape(shape.value, indent) + ", ... }";
    case "optional":
      return describeShape(shape.inner, indent);
    default:
      return samples[shape.type];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function first<T>(items: readonly T[], check: (item: T, index: number) => string | null) {
  for (const [index, item] of items.entries()) {
    const problem = check(item, index);
    if (problem !== null) return problem;
  }
  return null;
}

function structMismatch(
  fields: Readonly<Record<string, Shape>>,
  value: unknown,
  path: string,
): string | null {
  if (!isRecord(value)) return path + " must be an object";
  return first(Object.entries(fields), ([key, field]) =>
    shapeMismatch(field, value[key], path + "." + key),
  );
}

export function shapeMismatch(shape: Shape, value: unknown, path = "result"): string | null {
  switch (shape.type) {
    case "struct":
      return structMismatch(shape.fields, value, path);
    case "array":
      if (!Array.isArray(value)) return path + " must be a list";
      return first(value, (item, index) =>
        shapeMismatch(shape.item, item, path + "[" + index + "]"),
      );
    case "literals":
      return typeof value === "string" && shape.values.includes(value)
        ? null
        : path + " must be one of " + shape.values.join(", ");
    case "record":
      if (!isRecord(value)) return path + " must be an object";
      return first(Object.entries(value), ([key, item]) =>
        shapeMismatch(shape.value, item, path + "." + key),
      );
    case "optional":
      return value === undefined || value === null ? null : shapeMismatch(shape.inner, value, path);
    default:
      return typeof value === shape.type ? null : path + " must be a " + shape.type;
  }
}

const parseAttempts = 2000;
const scanBudget = 32_000_000;

function closing(text: string, start: number) {
  let depth = 0;
  let inside = false;
  let escaped = false;
  for (let index = start; index < text.length; index++) {
    const char = text[index];
    if (inside) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inside = false;
    } else if (char === '"') inside = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return index;
  }
  return -1;
}

function escapedControls(text: string) {
  let inside = false;
  let escaped = false;
  let out = "";
  for (const char of text) {
    if (inside && !escaped && char < " ") {
      out += JSON.stringify(char).slice(1, -1);
      continue;
    }
    if (char === '"' && !escaped) inside = !inside;
    escaped = inside && char === "\\" && !escaped;
    out += char;
  }
  return out;
}

function parsed(text: string): unknown {
  for (const candidate of [text, escapedControls(text)]) {
    try {
      return JSON.parse(candidate) as unknown;
    } catch {
      continue;
    }
  }
  return undefined;
}

export function jsonObjects(text: string): unknown[] {
  const found: unknown[] = [];
  let tried = 0;
  let scanned = 0;
  for (let start = text.indexOf("{"); start >= 0 && ++tried <= parseAttempts;) {
    const end = closing(text, start);
    scanned += (end < 0 ? text.length : end) - start;
    if (scanned > scanBudget) break;
    const value = end < 0 ? undefined : parsed(text.slice(start, end + 1));
    found.push(value);
    start = text.indexOf("{", value === undefined ? start + 1 : end + 1);
  }
  return found;
}

export function extractJson(text: string): unknown {
  return jsonObjects(text)
    .filter((value) => value !== undefined)
    .at(-1);
}
