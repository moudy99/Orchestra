import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applyPatches, composer, patches } from "./patches.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const source = "https://github.com/pingdotgg/t3code";
const marker = "orchestra-interface.json";

function fail(message) {
  console.error("Orchestra interface build stopped: " + message);
  process.exit(1);
}

function option(name, fallback) {
  const index = process.argv.indexOf("--" + name);
  return index > 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function run(command, args, cwd) {
  const line = [command, ...args].join(" ");
  console.log("> " + line);
  const result = spawnSync(line, { cwd, stdio: "inherit", shell: true });
  if (result.status !== 0) fail(command + " exited with " + (result.status ?? result.signal));
}

function capture(command, args) {
  const result = spawnSync([command, ...args].join(" "), { encoding: "utf8", shell: true });
  return result.status === 0 ? result.stdout.trim() : "";
}

function hostVersion() {
  const launcher = '"' + join(homedir(), ".t3", "bin", "t3.cmd") + '"';
  return (capture(launcher, ["--version"]).match(/\d+\.\d+\.\d+\S*/) ?? [""])[0];
}

function addRoute(work) {
  const file = join(work, "apps", "web", "src", "routes", "_chat.settings.orchestra.tsx");
  writeFileSync(
    file,
    [
      'import { createFileRoute } from "@tanstack/react-router";',
      'import { OrchestraSettingsPage } from "../components/orchestra";',
      "",
      'export const Route = createFileRoute("/_chat/settings/orchestra")({',
      "  validateSearch: (raw: Record<string, unknown>) => ({",
      "    orchestration:",
      '      typeof raw.orchestration === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(raw.orchestration)',
      "        ? raw.orchestration",
      "        : undefined,",
      "    tab:",
      '      raw.tab === "route" || raw.tab === "limits" || raw.tab === "history"',
      "        ? raw.tab",
      "        : undefined,",
      "  }),",
      "  component: OrchestraSettingsPage,",
      "});",
      "",
    ].join("\n"),
  );
}

function patchTable(folder) {
  try {
    applyPatches(folder);
  } catch (error) {
    fail(String(error instanceof Error ? error.message : error));
  }
}

function fetchSource(work, version) {
  if (existsSync(join(work, composer))) return;
  if (!capture("git", ["--version"])) fail("Git is required and was not found on PATH");
  const flags = ["-c", "core.longpaths=true", "clone", "--depth", "1", "--branch", "v" + version];
  run("git", [...flags, source, '"' + work + '"']);
}

function addOrchestra(work, entry) {
  const from = join(here, "orchestra");
  const to = join(work, "apps", "web", "src", "components", "orchestra");
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  const target = join(to, "entry.ts");
  writeFileSync(
    target,
    readFileSync(target, "utf8").replace("__ORCHESTRA_ENTRY__", entry.replaceAll("\\", "\\\\")),
  );
  addRoute(work);
  patchTable(work);
}

function build(work) {
  const { packageManager } = JSON.parse(readFileSync(join(work, "package.json"), "utf8"));
  const pnpm = /^pnpm@\d+\.\d+\.\d+$/.test(packageManager) ? packageManager : "pnpm";
  run(
    "npx",
    ["--yes", pnpm, "install", "--filter", '"@t3tools/web..."', "--frozen-lockfile"],
    work,
  );
  run("npx", ["--yes", pnpm, "exec", "vp", "build"], join(work, "apps", "web"));
}

function publish(work, out, version) {
  if (existsSync(out) && !existsSync(join(out, marker)))
    fail("the output folder exists and was not made by Orchestra: " + out);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const dist = join(work, "apps", "web", "dist");
  cpSync(dist, out, { recursive: true, filter: (file) => !file.endsWith(".map") });
  const note = {
    host: version,
    entry,
    source,
    notice: "Local unofficial build with the Orchestra button",
    ui: 2,
    patches: patches.map((patch) => patch.id),
  };
  writeFileSync(join(out, marker), JSON.stringify(note, null, 2));
}

const root = resolve(here, "..", "..", "..");
const version = option("t3", hostVersion());
if (!/^\d+\.\d+\.\d+$/.test(version))
  fail("T3 Code " + (version || "of an unknown version") + " is not a release this build supports");
const kept = process.argv.includes("--work");
const work = resolve(option("work", join(root, "build", "t3code-" + version)));
const out = resolve(option("out", join(root, "interface", version)));
const entry = resolve(option("entry", join(here, "..", "entry.md")));

if (!kept) rmSync(work, { recursive: true, force: true });
fetchSource(work, version);
addOrchestra(work, entry);
build(work);
publish(work, out, version);
if (!kept) rmSync(work, { recursive: true, force: true });
console.log("\nThe Orchestra interface for T3 Code " + version + " is ready.");
console.log(
  "In T3 Code choose View > Use Custom Frontend, paste this folder and choose Trust and Use:",
);
console.log(out);
console.log("View > Restore Bundled Frontend switches back at any time.");
