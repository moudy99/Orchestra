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
  lockFile,
  removeGenerated,
  sweep,
  tidy,
  uninstallDeps,
  type Places,
} from "./setup-host.ts";

type Bundle = Readonly<{ manifest: unknown; files: Record<string, string> }>;

const flags = new Set(process.argv.slice(2));
const say = (text: string) => console.log(text);

function bundle(): Bundle {
  const at = process.argv.indexOf("--payload");
  const text =
    at > 0 ? readFileSync(process.argv[at + 1], "utf8") : getAsset("payload.json", "utf8");
  return JSON.parse(text) as Bundle;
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
  return { root, t3Home, hostVersion, architecture: process.arch, cli, stopRuns };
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
  const script = join(places.root, "versions", version, "interface", "build.mjs");
  const result = spawnSync("node", [script, "--t3", places.hostVersion], { stdio: "inherit" });
  if (result.error) say("Node.js is needed for the Orchestra button and was not found on PATH.");
  return result.status ?? 1;
}

async function addButton(places: Places) {
  if (flags.has("--no-interface")) return false;
  if (existsSync(join(interfaceFolder(places), interfaceMarker))) return true;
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
  nextSteps(places, result.report.version ?? "", await addButton(places));
  return 0;
}

function refused(places: Places, reason: string, item?: string) {
  say("Uninstall stopped: " + reason + (item ? " (" + item + ")" : ""));
  if (reason === "uncertain-writer") {
    say("A run is still active, or T3 Code could not list its runs. Open T3 Code with");
    say("Settings > Labs > Workflows on, let runs finish or cancel them, or add --stop-runs.");
  }
  if (reason === "locked") say(busy(places));
  if (reason === "not-installed") tidy(places, false);
  return 1;
}

async function runUninstall(places: Places) {
  const deps = uninstallDeps(places);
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

function busy(places: Places) {
  return "Another Orchestra setup is running. If none is, delete " + lockFile(places) + ".";
}

async function alone(places: Places, work: () => Promise<number>) {
  const code = await withLifecycle(uninstallDeps(places), "setup", work, undefined);
  if (code !== 0) sweep(places);
  return code ?? say(busy(places)) ?? 1;
}

async function main() {
  const places = locate();
  if (typeof places === "string") return say(places) ?? 2;
  if (flags.has("--uninstall")) return runUninstall(places);
  if (flags.has("--status")) return runStatus(places);
  if (flags.has("--build-interface")) return alone(places, () => runBuild(places));
  return alone(places, () => runInstall(places));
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
