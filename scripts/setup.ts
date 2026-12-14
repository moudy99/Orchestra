import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { getAsset, isSea } from "node:sea";
import { install } from "../installer/windows/install.ts";
import { evidenceConfirmation, uninstall } from "../installer/windows/uninstall.ts";
import {
  digest,
  installDeps,
  interfaceMarker,
  removeGenerated,
  tidy,
  uninstallDeps,
  type Places,
} from "./setup-host.ts";

type Bundle = Readonly<{ manifest: { version: string }; files: Record<string, string> }>;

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
  const hostVersion = /\d+\.\d+\.\d+/.exec(cli(["--version"]) ?? "")?.[0];
  if (!hostVersion) return "The T3 Code version could not be read.";
  const root = join(local, "Orchestra");
  const stopRuns = flags.has("--stop-runs");
  return { root, t3Home, hostVersion, architecture: process.arch, cli, stopRuns };
}

function nextSteps(places: Places, version: string) {
  const entry = join(places.root, "versions", version, "entry.md");
  say("\nNext steps");
  say("1. In T3 Code turn on Settings > Labs > Workflows. Orchestra never edits T3 settings.");
  say("2. For the Orchestra button, run this installer again with --build-interface.");
  say("   It needs Git and Node.js and builds T3 Code's interface from its public source.");
  say("3. Without the button, start a message with this line and add your request:");
  say("   Use Orchestra for this request. Before anything else, read and follow " + entry);
}

async function runInstall(places: Places) {
  const { manifest, files } = bundle();
  say("Installing Orchestra " + manifest.version + " for T3 Code " + places.hostVersion + ".");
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
  nextSteps(places, manifest.version);
  return 0;
}

async function runUninstall(places: Places) {
  const deps = uninstallDeps(places);
  for (const path of removeGenerated(places)) say("Removed generated folder " + path);
  const remove = flags.has("--remove-data");
  const confirmation = remove ? evidenceConfirmation(await deps.evidence(), digest) : null;
  const dataChoice = remove
    ? ({ kind: "remove", confirmation } as const)
    : ({ kind: "retain" } as const);
  const result = await uninstall(deps, { holder: "setup", dataChoice });
  if (!result.ok) {
    say("Uninstall stopped: " + result.reason + (result.item ? " (" + result.item + ")" : ""));
    if (result.reason === "uncertain-writer")
      say("A run is still active. Let it finish, cancel it, or add --stop-runs.");
    if (result.reason === "not-installed") tidy(places, false);
    return 1;
  }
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

async function runBuild(places: Places) {
  const [mine] = (await installDeps(places).host()).registrations;
  if (!mine) return say("Install Orchestra first.") ?? 1;
  const script = join(places.root, "versions", mine.version, "interface", "build.mjs");
  const line = 'node "' + script + '" --t3 ' + places.hostVersion;
  return spawnSync(line, { stdio: "inherit", shell: true }).status ?? 1;
}

async function main() {
  const places = locate();
  if (typeof places === "string") return say(places) ?? 2;
  if (flags.has("--uninstall")) return runUninstall(places);
  if (flags.has("--status")) return runStatus(places);
  if (flags.has("--build-interface")) return runBuild(places);
  return runInstall(places);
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
