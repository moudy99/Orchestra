import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, dirname, sep } from "node:path";
import test from "node:test";
import ts from "typescript";

const root = resolve("src");
const allowed: Record<string, string[]> = {
  domain: ["domain"],
  application: ["application", "domain"],
  adapters: ["adapters", "application", "domain"],
  presentation: ["presentation", "application", "domain"],
};

const adapterBuiltins = [
  "node:buffer",
  "node:crypto",
  "node:fs",
  "node:fs/promises",
  "node:net",
  "node:os",
  "node:path",
  "node:sqlite",
];

function dependencies(path: string) {
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  const imports: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const target = node.moduleSpecifier;
      if (target && ts.isStringLiteral(target)) imports.push(target.text);
    }
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(source) === "require")
    ) {
      const target = node.arguments[0];
      assert.ok(target && ts.isStringLiteral(target), "Use literal module paths in " + path);
      imports.push(target.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return imports;
}

function adapterException(path: string, dependency: string): boolean {
  if (dependency === "zod" || adapterBuiltins.includes(dependency)) return true;
  if (dependency === "node:child_process")
    return relative(resolve("src/adapters/git"), path).split(sep)[0] !== "..";
  const target = resolve(dirname(path), dependency);
  return relative(resolve("templates"), target).split(sep)[0] !== ".." && target.endsWith(".json");
}

function approved(layer: string, path: string, dependency: string, permitted: readonly string[]) {
  if (layer === "adapters" && adapterException(path, dependency)) return true;
  const location = relative(root, resolve(dirname(path), dependency));
  return dependency.startsWith(".") && permitted.includes(location.split(sep)[0]);
}

for (const [layer, permitted] of Object.entries(allowed)) {
  test(layer + " imports only approved dependencies", () => {
    const folder = join(root, layer);
    for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(file)) continue;
      const path = join(folder, file);
      for (const dependency of dependencies(path))
        assert.ok(
          approved(layer, path, dependency, permitted),
          path + " must not import " + dependency,
        );
    }
  });
}

test("installer imports only its own modules", () => {
  const folder = resolve("installer");
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    if (!/\.ts$/.test(file)) continue;
    const path = join(folder, file);
    for (const dependency of dependencies(path)) {
      const target = relative(folder, resolve(dirname(path), dependency));
      assert.ok(
        dependency.startsWith(".") && target.split(sep)[0] !== "..",
        path + " must not import " + dependency,
      );
    }
  }
});
