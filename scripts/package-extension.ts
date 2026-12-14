import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkManifest, orchestraRoot } from "../installer/windows/manifest.ts";
import { digest } from "./setup-host.ts";

const version = "1.1.0";
const packageName = "@moudy99/orchestra";
const supportedHosts = ["0.1.16"];
const out = resolve(".run", "npm");
const sources: Readonly<Record<string, string>> = {
  "lib/adapters/t3/full-team.js": "dist/src/adapters/t3/full-team.js",
  "lib/adapters/t3/stages.js": "dist/src/adapters/t3/stages.js",
  "lib/adapters/t3/briefs.js": "dist/src/adapters/t3/briefs.js",
  "lib/adapters/t3/requests.js": "dist/src/adapters/t3/requests.js",
  "lib/adapters/git/head.js": "dist/src/adapters/git/head.js",
  "lib/domain/decisions.js": "dist/src/domain/decisions.js",
  "lib/domain/team.js": "dist/src/domain/team.js",
  "lib/full-team.json": "templates/full-team.json",
  "entry.md": "extension/entry.md",
  "start.cmd": "extension/start.cmd",
  "interface/build.mjs": "extension/interface/build.mjs",
  "interface/OrchestraButton.tsx": "extension/interface/OrchestraButton.tsx",
};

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
    architecture: process.arch,
    registrationId: "orchestra.full-team",
    ownedPaths: Object.keys(files),
    payloadDigests: Object.fromEntries(digests),
    hostPairs: supportedHosts.map((host) => ({ desktop: host, server: host })),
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

function packageJson() {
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
    os: ["win32"],
    cpu: [process.arch],
  };
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "payload.json"), JSON.stringify(payload()));
npmPackage();
