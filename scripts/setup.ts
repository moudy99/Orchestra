import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { getAsset, isSea } from "node:sea";
import { install, installedIntact } from "../installer/windows/install.ts";
import { checkManifest } from "../installer/windows/manifest.ts";
import { supports, withLifecycle } from "../installer/windows/preflight.ts";
import { evidenceConfirmation, uninstall } from "../installer/windows/uninstall.ts";
import {
  digest,
  foreignWorkflow,
  installDeps,
  interfaceMarker,
  interfaceReady,
  removeGenerated,
  sweep,
  tidy,
  uninstallDeps,
  unlinked,
  type Places,
} from "./setup-host.ts";

type Bundle = Readonly<{ manifest: unknown; files: Record<string, string> }>;

const flags = new Set(process.argv.slice(2));
const say = (text: string) => console.log(text);

function bundle(): Bundle {
  const at = isSea() ? -1 : process.argv.indexOf("--payload");
  const text =
    at > 0 ? readFileSync(process.argv[at + 1], "utf8") : getAsset("payload.json", "utf8");
  return JSON.parse(text) as Bundle;
}

function runningServer(t3Home: string, fallback: string) {
  try {
    const state = join(t3Home, "userdata", "server-runtime.json");
    const { serverVersion, pid } = JSON.parse(readFileSync(state, "utf8")) as {
      serverVersion?: unknown;
      pid?: unknown;
    };
    process.kill(Number(pid), 0);
    return typeof serverVersion === "string" ? serverVersion : fallback;
  } catch {
    return fallback;
  }
}

function locate(): Places | string {
  const local = process.env.LOCALAPPDATA;
  if (!local) return "LOCALAPPDATA is not set. Orchestra installs per user on Windows.";
  if (process.arch !== "x64" && process.arch !== "arm64") return "Unsupported processor.";
  const t3Home = process.env.T3CODE_HOME ?? join(homedir(), ".t3");
  const launcher = join(t3Home, "bin", "t3.cmd");
  if (!existsSync(launcher)) return "T3 Code was not found. Install it and open it once.";
  const cli = (args: readonly string[]) => {
    const line = ['"' + launcher + '"', ...args].join(" ");
    const result = spawnSync(line, { encoding: "utf8", shell: true, windowsHide: true });
    return result.status === 0 ? result.stdout : undefined;
  };
  const hostVersion = /\d+\.\d+\.\d+\S*/.exec(cli(["--version"]) ?? "")?.[0];
  if (!hostVersion) return "The T3 Code version could not be read.";
  const root = join(local, "Orchestra");
  const stopRuns = flags.has("--stop-runs");
  const serverVersion = runningServer(t3Home, hostVersion);
  const architecture = process.arch;
  return { root, t3Home, hostVersion, serverVersion, architecture, cli, stopRuns };
}

function interfaceFolder(places: Places) {
  return join(places.root, "interface", places.hostVersion);
}

function nextSteps(places: Places, version: string, button: boolean) {
  const entry = join(places.root, "versions", version, "entry.md");
  say("\nNext steps");
  say("1. In T3 Code turn on Settings > Labs > Workflows. Orchestra never edits T3 settings.");
  if (button) {
    say("2. For the Orchestra button choose View > Use Custom Frontend in T3 Code, paste");
    say("   " + interfaceFolder(places));
    say("   and choose Trust and Use. Only you can make that choice.");
  } else {
    say("2. The Orchestra button was not built. Run this installer again with");
    say("   --build-interface. It needs Git and Node.js.");
  }
  say("3. Without the button, start a message with this line and add your request:");
  say("   Use Orchestra for this request. Before anything else, read and follow " + entry);
}

async function runBuild(places: Places) {
  const checked = checkManifest(bundle().manifest);
  const host = await installDeps(places).host();
  if (!checked.ok || !installedIntact(checked.manifest, host, digest))
    return say("The installed files do not match this installer. Run it without options.") ?? 1;
  if (!supports(checked.manifest, host))
    return say("This build cannot add the button to T3 Code " + places.hostVersion + ".") ?? 1;
  const { version } = checked.manifest;
  unlinked(places, join(places.root, "build", "t3code-" + places.hostVersion));
  unlinked(places, interfaceFolder(places));
  const script = join(places.root, "versions", version, "interface", "build.mjs");
  const result = spawnSync("node", [script, "--t3", places.hostVersion], { stdio: "inherit" });
  if (result.error) say("Node.js is needed for the Orchestra button and was not found on PATH.");
  return result.status ?? 1;
}

async function addButton(places: Places, version: string) {
  if (flags.has("--no-interface")) return false;
  if (interfaceReady(places, version)) return true;
  say("\nAdding the Orchestra button. This builds T3 Code's interface from its public");
  say("source on this machine. It needs Git and Node.js and takes about ten minutes.");
  return (await runBuild(places)) === 0;
}

async function runInstall(places: Places) {
  const { manifest, files } = bundle();
  const foreign = foreignWorkflow(places);
  if (foreign)
    return say(foreign + " was not written by this Orchestra build. Move it away first.") ?? 1;
  say("Installing Orchestra for T3 Code " + places.hostVersion + ".");
  say("This pilot build is not code-signed. It checks every file against its own manifest.");
  const result = await install(installDeps(places), manifest, { signature: "valid", files });
  if (!result.ok) {
    say("Nothing was activated. Reasons: " + result.report.reasons.join(", "));
    if (result.report.reasons.includes("unsupported-host-pair"))
      say("This build supports only the T3 Code versions listed in the release notes.");
    return 1;
  }
  say(result.reused ? "Orchestra was already registered. Files verified." : "Installed.");
  say("Files: " + places.root);
  const version = result.report.version ?? "";
  nextSteps(places, version, await addButton(places, version));
  return 0;
}

function refused(places: Places, reason: string, item?: string) {
  say("Uninstall stopped: " + reason + (item ? " (" + item + ")" : ""));
  if (reason === "uncertain-writer") {
    say("A run is still active, or T3 Code could not list its runs. Open T3 Code with");
    say("Settings > Labs > Workflows on, let runs finish or cancel them, or add --stop-runs.");
  }
  if (reason === "not-installed") tidy(places, false);
  return 1;
}

async function runUninstall(places: Places) {
  const held = { lock: async () => "held", unlock: async () => undefined };
  const deps = { ...uninstallDeps(places), ...held };
  const remove = flags.has("--remove-data");
  const confirmation = remove ? evidenceConfirmation(await deps.evidence(), digest) : null;
  const dataChoice = remove
    ? ({ kind: "remove", confirmation } as const)
    : ({ kind: "retain" } as const);
  const result = await uninstall(deps, { holder: "setup", dataChoice });
  if (!result.ok) return refused(places, result.reason, result.item);
  for (const path of removeGenerated(places)) say("Removed generated folder " + path);
  const { stage, remainingPaths, retainedReports } = result.uninstall;
  tidy(places, remove && retainedReports.length === 0);
  say(stage === "complete" ? "Orchestra was removed." : "Removed with items needing attention.");
  if (remainingPaths.length) say("Left in place: " + remainingPaths.join(", "));
  if (retainedReports.length)
    say("Kept " + retainedReports.length + " request files. Add --remove-data to delete them.");
  const foreign = foreignWorkflow(places);
  if (foreign) say("Left in place because it was changed after installing: " + foreign);
  say("If T3 Code still uses the Orchestra interface, choose View > Restore Bundled Frontend.");
  return stage === "complete" ? 0 : 1;
}

async function runStatus(places: Places) {
  const host = await installDeps(places).host();
  const [mine] = host.registrations;
  say("T3 Code " + places.hostVersion + ", Orchestra folder " + places.root);
  say(mine ? "Registered: Orchestra " + mine.version : "Orchestra is not registered.");
  const builds = join(places.root, "interface");
  const built = existsSync(builds)
    ? readdirSync(builds).filter((name) => existsSync(join(builds, name, interfaceMarker)))
    : [];
  say(built.length ? "Interface built for T3 Code " + built.join(", ") : "No interface build.");
  return 0;
}

async function alone(places: Places, work: () => Promise<number>, fresh = false) {
  const tidied = async () => {
    const code = await work();
    if (code !== 0 && fresh) sweep(places);
    return code;
  };
  const code = await withLifecycle(uninstallDeps(places), "setup", tidied, undefined);
  return code ?? say("Another Orchestra setup is running. Wait for it to finish.") ?? 1;
}

async function main() {
  const places = locate();
  if (typeof places === "string") return say(places) ?? 2;
  if (flags.has("--uninstall")) return alone(places, () => runUninstall(places));
  if (flags.has("--status")) return runStatus(places);
  if (flags.has("--build-interface")) return alone(places, () => runBuild(places));
  return alone(places, () => runInstall(places), true);
}

async function finish(code: number) {
  if (isSea() && !flags.size && process.stdin.isTTY) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    await prompt.question("\nPress Enter to close.");
    prompt.close();
  }
  process.exitCode = code;
}

main().then(finish, (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  return finish(1);
});
