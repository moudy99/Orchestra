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
};

const adapterBuiltins = ["node:buffer", "node:crypto", "node:fs", "node:fs/promises", "node:path"];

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

for (const [layer, permitted] of Object.entries(allowed)) {
  test(layer + " imports only approved dependencies", () => {
    const folder = join(root, layer);
    for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(file)) continue;
      const path = join(folder, file);
      for (const dependency of dependencies(path)) {
        if (layer === "adapters" && dependency === "zod") continue;
        if (layer === "adapters" && adapterBuiltins.includes(dependency)) continue;
        const target = resolve(dirname(path), dependency);
        const location = relative(root, target);
        if (
          layer === "adapters" &&
          relative(resolve("templates"), target).split(sep)[0] !== ".." &&
          target.endsWith(".json")
        )
          continue;
        assert.ok(
          dependency.startsWith(".") && permitted.includes(location.split(sep)[0]),
          path + " must not import " + dependency,
        );
      }
    }
  });
}
