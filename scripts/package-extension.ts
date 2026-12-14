import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { checkManifest, orchestraRoot } from "../installer/windows/manifest.ts";
import { digest } from "./setup-host.ts";

const version = "1.0.0";
const supportedHosts = ["0.1.16"];
const fuse = "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2";
const out = resolve(".run", "release");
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

function executable() {
  const name = "Orchestra-Setup-" + version + "-" + process.arch + ".exe";
  const config = {
    main: "setup.cjs",
    output: "setup.blob",
    assets: { "payload.json": "payload.json" },
  };
  writeFileSync(
    join(out, "sea.json"),
    JSON.stringify({ ...config, disableExperimentalSEAWarning: true }),
  );
  const entry = '"' + resolve("scripts", "setup.ts") + '"';
  run("npx esbuild", [entry, "--bundle", "--platform=node", "--format=cjs", "--outfile=setup.cjs"]);
  run('"' + process.execPath + '"', ["--experimental-sea-config", "sea.json"]);
  copyFileSync(process.execPath, join(out, name));
  run("npx postject", [name, "NODE_SEA_BLOB", "setup.blob", "--sentinel-fuse", fuse]);
  const sum = digest(readFileSync(join(out, name), "latin1")).slice("sha256:".length);
  writeFileSync(join(out, "SHA256SUMS.txt"), sum + "  " + name + "\n");
  for (const file of ["sea.json", "setup.cjs", "setup.blob"]) rmSync(join(out, file));
  console.log(name + " " + sum);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "payload.json"), JSON.stringify(payload()));
console.log("Wrote " + join(out, "payload.json"));
if (process.argv.includes("--exe")) executable();
