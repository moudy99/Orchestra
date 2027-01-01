import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkManifest,
  orchestraRoot,
  type ManifestArchitecture,
} from "../installer/windows/manifest.ts";
import { digest } from "./setup-host.ts";

import { out, packageName, sources, version } from "./payload-sources.ts";

export const manifestArchitecture: ManifestArchitecture = "universal";
export const packageArchitectures = ["x64", "arm64"] as const;

function content(path: string, source: string) {
  const text = readFileSync(source, "latin1").replaceAll("\r\n", "\n");
  return path.endsWith(".cmd") ? text.replaceAll("\n", "\r\n") : text;
}

function run(command: string, args: readonly string[]) {
  const line = [command, ...args].join(" ");
  const result = spawnSync(line, { cwd: out, stdio: "inherit", shell: true });
  if (result.status !== 0) throw new Error(line + " failed");
}

function payload() {
  const files: Record<string, string> = {};
  for (const [path, source] of Object.entries(sources))
    files[orchestraRoot + "/" + path] = content(path, source);
  const digests = Object.entries(files).map(([path, text]) => [path, digest(text)]);
  const manifest = {
    protocol: 1,
    version,
    architecture: manifestArchitecture,
    registrationId: "orchestra.full-team",
    ownedPaths: Object.keys(files),
    payloadDigests: Object.fromEntries(digests),
    hostPolicy: "thread-reader",
    hostPairs: [],
  };
  const checked = checkManifest(manifest);
  if (!checked.ok) throw new Error("Invalid manifest: " + JSON.stringify(checked.issues));
  return { manifest, files };
}

function npmPackage() {
  const entry = '"' + resolve("scripts", "setup.ts") + '"';
  const bundleArgs = ["--bundle", "--platform=node", "--target=node24", "--format=cjs"];
  const shebang = '"--banner:js=#!/usr/bin/env node"';
  const meta = "--metafile=meta.json";
  run("npx esbuild", [
    entry,
    ...bundleArgs,
    shebang,
    meta,
    "--outfile=cli.cjs",
    "--log-level=warning",
  ]);
  writeFileSync(join(out, "LICENSE"), readFileSync("LICENSE", "utf8") + notices());
  rmSync(join(out, "meta.json"));
  copyFileSync(resolve("extension", "npm", "README.md"), join(out, "README.md"));
  writeFileSync(join(out, "package.json"), JSON.stringify(packageJson(), null, 2) + "\n");
  console.log("Wrote " + packageName + "@" + version + " to " + out);
}

function notices() {
  const meta = JSON.parse(readFileSync(join(out, "meta.json"), "utf8")) as { inputs: object };
  const folders = new Set(
    Object.keys(meta.inputs)
      .map((path) => /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1])
      .filter((folder): folder is string => !!folder),
  );
  const parts = [...folders].sort().map((folder) => {
    const root = resolve(out, folder);
    const { name, version: used } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const license = readdirSync(root).find((file) => /^licen[cs]e/i.test(file));
    if (!license) throw new Error("No license file in " + name);
    return "\n---\n\n" + name + " " + used + "\n\n" + readFileSync(join(root, license), "utf8");
  });
  return "\n\nThird-party software bundled in cli.cjs\n" + parts.join("");
}

export function packageJson() {
  return {
    name: packageName,
    version,
    description:
      "Run a Full Team of AI agents on one change inside T3 Code. Unofficial, not affiliated with T3 Code.",
    keywords: ["t3code", "ai", "agents", "workflow", "orchestra"],
    license: "MIT",
    author: "moudy99",
    homepage: "https://github.com/moudy99/Orchestra#readme",
    bugs: { url: "https://github.com/moudy99/Orchestra/issues" },
    repository: { type: "git", url: "git+https://github.com/moudy99/Orchestra.git" },
    bin: { orchestra: "cli.cjs" },
    files: ["cli.cjs", "payload.json"],
    engines: { node: ">=24.12" },
    os: ["win32", "darwin"],
    cpu: [...packageArchitectures],
  };
}

function main() {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "payload.json"), JSON.stringify(payload()));
  npmPackage();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
