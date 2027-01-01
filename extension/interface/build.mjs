import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buttonFingerprint } from "./fingerprint.mjs";
import { applyPatches, composer, patches } from "./patches.mjs";
import { buildFromSource } from "./source.mjs";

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

function unquote(arg) {
  return /^".*"$/.test(arg) ? arg.slice(1, -1) : arg;
}

function run(command, args, cwd) {
  const line = [command, ...args].join(" ");
  console.log("> " + line);
  const result =
    process.platform === "win32"
      ? spawnSync(line, { cwd, stdio: "inherit", shell: true })
      : spawnSync(command, args.map(unquote), { cwd, stdio: "inherit" });
  if (result.status !== 0)
    throw new Error(command + " exited with " + (result.status ?? result.signal));
}

function capture(command, args) {
  const result =
    process.platform === "win32" && /\.(?:cmd|bat)$/i.test(command)
      ? spawnSync(['"' + command + '"', ...args].join(" "), {
          encoding: "utf8",
          shell: true,
          windowsHide: true,
        })
      : spawnSync(command, args, { encoding: "utf8", windowsHide: true });
  return result.status === 0 ? result.stdout.trim() : "";
}

function t3Launcher() {
  return (
    process.env.T3CODE_CLI_PATH ??
    join(homedir(), ".t3", "bin", process.platform === "win32" ? "t3.cmd" : "t3")
  );
}

export function hostVersion() {
  return (capture(t3Launcher(), ["--version"]).match(/\d+\.\d+\.\d+\S*/) ?? [""])[0];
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
  applyPatches(work);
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

function publish(work, out, sourceVersion, version, entry) {
  if (existsSync(out) && !existsSync(join(out, marker)))
    fail("the output folder exists and was not made by Orchestra: " + out);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const dist = join(work, "apps", "web", "dist");
  cpSync(dist, out, { recursive: true, filter: (file) => !file.endsWith(".map") });
  const note = {
    host: sourceVersion,
    builtFor: version,
    entry,
    fingerprint: buttonFingerprint(here),
    source,
    notice: "Local unofficial build with the Orchestra button",
    ui: 2,
    patches: patches.map((patch) => patch.id),
  };
  writeFileSync(join(out, marker), JSON.stringify(note, null, 2));
}

export function guidance(out, version, platform = process.platform) {
  const windows = platform === "win32";
  return [
    "",
    "The Orchestra interface for T3 Code " + version + " is ready.",
    windows
      ? "In T3 Code press Alt to show the menu, choose View > Use Custom Frontend, paste this folder and choose Trust and Use:"
      : "In T3 Code open View > Use Custom Frontend from the menu bar, paste this folder and choose Trust and Use:",
    out,
    windows
      ? "Alt, then View > Restore Bundled Frontend, switches back at any time."
      : "View > Restore Bundled Frontend from the menu bar switches back at any time.",
  ];
}

function main() {
  const root = resolve(here, "..", "..", "..");
  const version = option("t3", hostVersion());
  if (
    version.length > 80 ||
    !/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9]+(?:[.+-][a-zA-Z0-9]+)*)?$/.test(version)
  )
    fail("Could not read a safe T3 Code release tag.");
  const kept = process.argv.includes("--work");
  const work = resolve(option("work", join(root, "build", "t3code-" + version)));
  const out = resolve(option("out", join(root, "interface", version)));
  const portable = process.argv.includes("--portable");
  const entry = portable
    ? "__ORCHESTRA_ENTRY__"
    : resolve(option("entry", join(here, "..", "conduct.md")));

  function prepare(sourceVersion) {
    if (!kept) rmSync(work, { recursive: true, force: true });
    fetchSource(work, sourceVersion);
    addOrchestra(work, entry);
    build(work);
  }

  try {
    const built = buildFromSource(version, kept, prepare);
    publish(work, out, built, version, entry);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
  if (!kept) rmSync(work, { recursive: true, force: true });
  for (const line of guidance(out, version)) console.log(line);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
