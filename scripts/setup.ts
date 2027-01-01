import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { install, installedIntact } from "../installer/windows/install.ts";
import {
  architectureFits,
  checkManifest,
  type Architecture,
  type PackageManifest,
} from "../installer/windows/manifest.ts";
import { hostTag, supports, supportsHost, withLifecycle } from "../installer/windows/preflight.ts";
import { evidenceConfirmation, uninstall } from "../installer/windows/uninstall.ts";
import {
  activeEntry,
  canReadThreads,
  digest,
  foreignWorkflow,
  frontendInUse,
  hostWorkers,
  installDeps,
  interfaceMarker,
  interfaceReady,
  interfaceSource,
  usesInterface,
  removeGenerated,
  selectedInterface,
  serves,
  sweep,
  tidy,
  uninstallDeps,
  unlinked,
  writeActive,
  type Places,
} from "./setup-host.ts";
import { assemble, download, overlayFor, t3Archive } from "./setup-fast.ts";
import { addShellFolder, removeShellFolder, shellState } from "./setup-shell.ts";
import {
  agree,
  banner,
  build,
  choose,
  fail,
  finish,
  interactive,
  note,
  report,
  say,
  step,
  warn,
  type Check,
} from "./setup-ui.ts";

type Bundle = Readonly<{ manifest: unknown; files: Record<string, string> }>;

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith("--")));
const options = ["--yes", "--no-interface", "--stop-runs", "--remove-data", "--help"];
const commands = ["install", "status", "doctor", "uninstall", "build-interface", "help"];
const minimumNode = [24, 12] as const;
const packageName = "@moudy99/orchestra";

function bundle(): Bundle {
  const given = args.find((arg) => arg.startsWith("--payload="))?.slice("--payload=".length);
  const beside = join(dirname(realpathSync(process.argv[1])), "payload.json");
  return JSON.parse(readFileSync(given ?? beside, "utf8")) as Bundle;
}

function manifestOf(): PackageManifest {
  const checked = checkManifest(bundle().manifest);
  if (!checked.ok) throw new Error("This package is damaged. Reinstall it from npm.");
  return checked.manifest;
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

function orchestraFolder() {
  if (process.platform === "win32") {
    const local = process.env.LOCALAPPDATA;
    return local ? join(local, "Orchestra") : undefined;
  }
  if (process.platform === "darwin")
    return join(homedir(), "Library", "Application Support", "Orchestra");
  return join(homedir(), ".orchestra");
}

function platformLabel(arch: string) {
  if (process.platform === "win32") return "Windows " + arch;
  if (process.platform === "darwin") return "macOS " + arch;
  return process.platform + " " + arch;
}

function menuHint(action: string) {
  if (process.platform === "win32")
    return "In T3 Code press Alt to show the menu, choose View > " + action + ",";
  return "In T3 Code open View > " + action + " from the menu bar,";
}

function locate(): Places | string {
  const folder = orchestraFolder();
  if (!folder) return "LOCALAPPDATA is not set. Orchestra installs per user on Windows.";
  if (process.arch !== "x64" && process.arch !== "arm64") return "Unsupported processor.";
  const t3Home = process.env.T3CODE_HOME ?? join(homedir(), ".t3");
  const launcher = join(t3Home, "bin", process.platform === "win32" ? "t3.cmd" : "t3");
  if (!existsSync(launcher)) return "T3 Code was not found. Install it and open it once.";
  const cli = (args: readonly string[]) => {
    if (process.platform === "win32") {
      const line = ['"' + launcher + '"', ...args].join(" ");
      const result = spawnSync(line, { encoding: "utf8", shell: true, windowsHide: true });
      return result.status === 0 ? stripVTControlCharacters(result.stdout) : undefined;
    }
    const result = spawnSync(launcher, args, { encoding: "utf8" });
    return result.status === 0 ? stripVTControlCharacters(result.stdout) : undefined;
  };
  const hostVersion = /\d+\.\d+\.\d+\S*/.exec(cli(["--version"]) ?? "")?.[0];
  if (!hostVersion || !hostTag(hostVersion)) return "The T3 Code version could not be read.";
  const root = folder;
  const stopRuns = flags.has("--stop-runs");
  const serverVersion = runningServer(t3Home, hostVersion);
  const architecture = process.arch;
  const threadReader = canReadThreads(cli);
  return { root, t3Home, hostVersion, serverVersion, architecture, cli, stopRuns, threadReader };
}

function interfaceFolder(places: Places) {
  return join(places.root, "interface", places.hostVersion);
}

function gitVersion() {
  const result = spawnSync("git", ["--version"], { encoding: "utf8", windowsHide: true });
  return result.status === 0 ? result.stdout.trim().replace(/^git version /, "") : undefined;
}

function nodeReady() {
  const [major = 0, minor = 0] = process.versions.node.split(".").map(Number);
  const [wantMajor, wantMinor] = minimumNode;
  return major > wantMajor || (major === wantMajor && minor >= wantMinor);
}

function compatibility(places: Places | string, manifest: PackageManifest): Check {
  const ok =
    typeof places !== "string" &&
    supportsHost(manifest, {
      desktop: places.hostVersion,
      server: places.serverVersion,
      threadReader: places.threadReader === true,
    });
  if (!manifest.hostPolicy) {
    const listed = manifest.hostPairs.map((pair) => pair.desktop);
    return {
      label: "Supported T3 Code version",
      ok,
      detail: "this release supports " + listed.join(", "),
      needed: true,
    };
  }
  const mismatch = typeof places !== "string" && places.serverVersion !== places.hostVersion;
  let detail = "Requires t3 thread show with --json and --messages.";
  if (mismatch)
    detail =
      "Running server " +
      places.serverVersion +
      " differs from the desktop. Restart T3 Code to finish the update.";
  else if (ok) detail = "Thread history and JSON output available.";
  return { label: "T3 Code compatibility", ok, detail, needed: true };
}

function environment(places: Places | string, manifest: PackageManifest): Check[] {
  const git = gitVersion();
  const found = typeof places !== "string";
  const architecture: Architecture | undefined =
    process.arch === "x64" || process.arch === "arm64" ? process.arch : undefined;
  const system =
    (process.platform === "win32" || process.platform === "darwin") &&
    architecture !== undefined &&
    architectureFits(manifest, architecture);
  return [
    {
      label: platformLabel(process.arch),
      ok: system,
      detail: process.platform + " " + process.arch,
      needed: true,
    },
    { label: "Node.js", ok: nodeReady(), detail: "v" + process.versions.node, needed: true },
    { label: "Git", ok: !!git, detail: git ?? "not found, needed for the button", needed: false },
    { label: "T3 Code", ok: found, detail: found ? places.hostVersion : places, needed: true },
    compatibility(places, manifest),
  ];
}

function nextSteps(places: Places, version: string, button: boolean, rebuilt = false) {
  const entry = join(places.root, "versions", version, "entry.md");
  const lines = [
    "1. Only the 1.x workflow in step 3 needs Settings > Labs > Workflows turned on in T3 Code.",
    "   Orchestra never edits T3 Code settings.",
  ];
  const active = button && usesInterface(places, version, rebuilt);
  const source = active ? selectedInterface(places)?.host : interfaceSource(places, version);
  if (button && source && source !== places.hostVersion)
    lines.push(
      "   This button uses frontend source " + source + " with T3 Code " + places.hostVersion + ".",
    );
  if (active)
    lines.push(
      "2. T3 Code already selects this Orchestra button. Your trust settings are unchanged.",
    );
  else if (button) {
    const hint = menuHint("Use Custom Frontend");
    const instruction =
      process.platform === "win32"
        ? "2. For the Orchestra button " + hint.slice("In T3 Code ".length) + " paste"
        : "2. For the Orchestra button " + hint + " paste";
    lines.push(
      instruction,
      "   " + interfaceFolder(places),
      "   and choose Trust and Use. Only you can make that choice.",
    );
  } else
    lines.push(
      "2. The Orchestra button was not built. Add it later with",
      "   npx " + packageName + " build-interface  (needs Git and Node.js)",
    );
  lines.push(
    "3. Without the button, start a message with this line and add your request:",
    "   Use Orchestra for this request. Before anything else, read and follow " + entry,
  );
  note(lines, "Next steps");
}

async function runBuild(places: Places) {
  const manifest = manifestOf();
  const host = await installDeps(places).host();
  if (!installedIntact(manifest, host, digest))
    return fail("The installed files do not match this package. Run install first.") ?? 1;
  if (!supports(manifest, host))
    return fail("This build cannot add the button to T3 Code " + places.hostVersion + ".") ?? 1;
  unlinked(places, join(places.root, "build", "t3code-" + places.hostVersion));
  unlinked(places, interfaceFolder(places));
  const script = join(places.root, "versions", manifest.version, "interface", "build.mjs");
  const log = join(places.root, "build", "interface-" + places.hostVersion + ".log");
  unlinked(places, log);
  const code = await build(
    [script, "--t3", places.hostVersion, "--entry", activeEntry(places)],
    log,
  );
  if (code === -1) fail("Node.js is needed for the Orchestra button and was not found on PATH.");
  if (code !== 0) return 1;
  writeActive(places, manifest.version);
  return 0;
}

async function quickButton(places: Places, version: string) {
  const overlay = overlayFor(places, version);
  if (!overlay) return false;
  const size = (overlay.blob.size / 1024 / 1024).toFixed(1);
  const job = {
    overlay,
    archive: t3Archive(places.root),
    staging: unlinked(places, join(places.root, "build", "button-" + places.hostVersion)),
    out: unlinked(places, interfaceFolder(places)),
    entry: activeEntry(places),
    download,
  };
  try {
    await step(
      "Getting the Orchestra button (" + size + " MB to download)",
      () => assemble(job),
      () => "Orchestra button ready",
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    warn("The quick setup stopped: " + reason + ". Building the button on this PC instead.");
    return false;
  }
  writeActive(places, version);
  return true;
}

async function addButton(places: Places, version: string) {
  if (usesInterface(places, version)) {
    writeActive(places, version);
    say("Reusing the selected Orchestra button across T3 Code updates.");
    return true;
  }
  if (!interfaceReady(places, version))
    return (await quickButton(places, version)) || (await runBuild(places)) === 0;
  writeActive(places, version);
  say("The Orchestra interface for T3 Code " + places.hostVersion + " is already built.");
  return true;
}

function installRefused(reasons: readonly string[], items: readonly string[] = []) {
  fail("Nothing was activated. Reasons: " + reasons.join(", "));
  if (reasons.includes("partial-layout"))
    say(
      "Orchestra's workflow files are incomplete: " +
        items.join(", ") +
        " is missing. Run uninstall, then install again.",
    );
  if (reasons.includes("unsupported-host-pair"))
    say("Run doctor to check the desktop, running server and thread commands.");
  if (reasons.includes("payload-mismatch"))
    say("Another build with this version is installed. Run uninstall, then install again.");
  return 1;
}

async function chooseMode() {
  if (flags.has("--no-interface")) return "workflow";
  const fallback = gitVersion() ? "full" : "workflow";
  return choose(
    "What would you like to install?",
    [
      { value: "full", label: "Full experience", hint: "workflow and the Orchestra button" },
      { value: "workflow", label: "Workflow only", hint: "add the button later" },
    ],
    fallback,
  );
}

async function runInstall(places: Places, version: string) {
  const { manifest, files } = bundle();
  const foreign = foreignWorkflow(places);
  if (foreign) return fail(foreign + " was not written by Orchestra. Move it away first.") ?? 1;
  if (hostWorkers(places).some((worker) => worker.state === "running"))
    return (
      fail(
        "An Orchestra workflow run is still active. Let it finish, answer its question or cancel it in T3 Code, then install again.",
      ) ?? 1
    );
  const mode = await chooseMode();
  if (!mode) return warn("Cancelled. Nothing was installed.") ?? 1;
  const result = await step(
    "Installing Orchestra " + version,
    () => install(installDeps(places), manifest, { signature: "valid", files }),
    (done) => (done.ok ? "Workflow registered, every file verified" : "Nothing was activated"),
  );
  if (!result.ok) return installRefused(result.report.reasons, result.report.items ?? []);
  say("Files: " + places.root);
  if (!orchestraLib(places, version, ["seed"]))
    warn("The orchestration library was not seeded. Run orchestra-lib seed later.");
  const button = mode === "full" && (await addButton(places, version));
  if (button && !orchestraLib(places, version, ["publish"]))
    warn("The library was not published to the interface. Run orchestra-lib publish later.");
  if (button) publishRuns(places, version);
  if (mode === "full" && !button) warn("Orchestra works without the button. See the next steps.");
  if (!button && existsSync(join(interfaceFolder(places), interfaceMarker)))
    warn(
      "The Orchestra button still runs an earlier Orchestra version. Update it with npx " +
        packageName +
        " build-interface.",
    );
  await offerShell(places);
  nextSteps(places, version, button);
  return 0;
}

const restartForShell =
  "Restart T3 Code so agents such as GLM can run commands and lead Orchestra runs.";

async function offerShell(places: Places) {
  const state = shellState();
  if (state.kind === "ready") return;
  if (state.kind === "no-git")
    return warn(
      "Agents such as GLM run commands with sh, which was not found. Install Git for Windows, then run install again.",
    );
  const asked =
    "Agents such as GLM run commands with sh. Add " + state.folder + " to your user PATH?";
  const allowed = interactive ? await agree(asked) : flags.has("--yes");
  if (!allowed)
    return warn(
      "Not added. To let agents such as GLM lead runs, add " + state.folder + " to PATH.",
    );
  if (!addShellFolder(places.root, state.folder))
    return warn("Your PATH could not be changed. Add " + state.folder + " to it yourself.");
  say("Added " + state.folder + " to your user PATH. " + restartForShell);
}

function refused(places: Places, reason: string, item?: string) {
  fail("Uninstall stopped: " + reason + (item ? " (" + item + ")" : ""));
  if (reason === "uncertain-writer") {
    say("A run is still active, or T3 Code could not list its runs. Open T3 Code with");
    say("Settings > Labs > Workflows on, let runs finish or cancel them, or add --stop-runs.");
  }
  if (reason === "not-installed") tidy(places, false);
  return 1;
}

function frontendRefused(places: Places) {
  const frontend = frontendInUse(places);
  if (!frontend) return false;
  fail("Uninstall stopped: T3 Code still shows the Orchestra button from " + frontend);
  say(menuHint("Restore Bundled Frontend"));
  say("then run uninstall again. Nothing was removed.");
  return true;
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
  const shell = removeShellFolder(places.root);
  if (shell) say("Removed " + shell + " from your user PATH, which Orchestra had added.");
  const { stage, remainingPaths, retainedReports } = result.uninstall;
  tidy(places, remove && retainedReports.length === 0);
  if (stage !== "complete") warn("Removed with items needing attention.");
  if (remainingPaths.length) say("Left in place: " + remainingPaths.join(", "));
  if (retainedReports.length)
    say("Kept " + retainedReports.length + " request files. Add --remove-data to delete them.");
  const foreign = foreignWorkflow(places);
  if (foreign) say("Left in place because it was changed after installing: " + foreign);
  return stage === "complete" ? 0 : 1;
}

type LibrarySummary = Readonly<{
  entries: readonly Readonly<{ name?: string; starter?: boolean; damaged?: boolean }>[];
  damaged: number;
}>;

function librarySummary(places: Places, version: string): LibrarySummary | undefined {
  const output = orchestraLib(places, version, ["list"]);
  if (!output) return undefined;
  try {
    const listed = JSON.parse(output) as {
      orchestrations?: readonly { name?: string; starter?: boolean; damaged?: boolean }[];
    };
    const entries = listed.orchestrations ?? [];
    return { entries, damaged: entries.filter((entry) => entry.damaged === true).length };
  } catch {
    return undefined;
  }
}

function orchestraLib(places: Places, version: string, args: readonly string[]) {
  const bin = join(places.root, "versions", version, "bin", "orchestra-lib.cjs");
  if (!existsSync(bin)) return undefined;
  const starter = join(places.root, "versions", version, "lib", "full-team.v2.json");
  const result = spawnSync(process.execPath, [bin, ...args], {
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, ORCHESTRA_LIB_STARTER: starter },
  });
  return result.status === 0 ? result.stdout : undefined;
}

function publishRuns(places: Places, version: string) {
  const bin = join(places.root, "versions", version, "bin", "orchestra-run.cjs");
  if (!existsSync(bin)) return;
  const result = spawnSync(process.execPath, [bin, "publish"], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.status !== 0)
    warn("Earlier runs were not listed in the Orchestra window. They appear after the next run.");
}

async function runStatus(places: Places) {
  const host = await installDeps(places).host();
  const [mine] = host.registrations;
  say("T3 Code " + places.hostVersion + ", Orchestra folder " + places.root);
  say(mine ? "Registered: Orchestra " + mine.version : "Orchestra is not registered.");
  const library = mine ? librarySummary(places, mine.version) : undefined;
  if (library)
    say(
      "Orchestrations: " +
        library.entries.length +
        " (starter: " +
        (library.entries.find((entry) => entry.starter === true)?.name ?? "none") +
        ")" +
        (library.damaged ? ", damaged: " + library.damaged : ""),
    );
  else say("Orchestrations: not readable. Run orchestra-lib list.");
  const builds = join(places.root, "interface");
  const built = existsSync(builds)
    ? readdirSync(builds).filter((name) => existsSync(join(builds, name, interfaceMarker)))
    : [];
  say(built.length ? "Interface folders: " + built.join(", ") : "No interface build.");
  selectedStatus(places, mine?.version);
  return 0;
}

function selectedStatus(places: Places, registered: string | undefined) {
  const selected = selectedInterface(places);
  if (!selected) return;
  const current = registered !== undefined && serves(places, selected, registered);
  const version = selected.version ?? (current ? registered : undefined);
  const name = version ? "Orchestra " + version : "an earlier Orchestra button";
  say("Selected button: " + name + " built from T3 Code " + selected.host);
  if (current) return;
  const ready = registered !== undefined && interfaceReady(places, registered);
  const choose =
    process.platform === "win32"
      ? "Press Alt, then use View > Use Custom Frontend to select "
      : "Open View > Use Custom Frontend from the menu bar and select ";
  warn(
    "T3 Code still selects a different Orchestra build. " +
      (ready ? choose + interfaceFolder(places) : "Run install to update the button."),
  );
}

async function alone(places: Places, work: () => Promise<number>, fresh = false) {
  const tidied = async () => {
    const code = await work();
    if (code !== 0 && fresh) sweep(places);
    return code;
  };
  const code = await withLifecycle(uninstallDeps(places), "setup", tidied, undefined);
  return code ?? fail("Another Orchestra setup is running. Wait for it to finish.") ?? 1;
}

function closing(
  code: number,
  success: string,
  failure = "Setup stopped. See the messages above.",
) {
  finish(code === 0 ? success : failure, code === 0);
  return code;
}

function usage(code: number) {
  note(
    [
      "install          Install Orchestra and the button (default)",
      "status           Show what is installed",
      "doctor           Check this machine without changing anything",
      "uninstall        Remove Orchestra and keep request files",
      "build-interface  Build or rebuild the Orchestra button",
      "",
      "--yes            Use the defaults and never ask",
      "--no-interface   Install without the Orchestra button",
      "--stop-runs      Let uninstall cancel Orchestra runs that are still active",
      "--remove-data    Let uninstall delete request files too",
    ],
    "npx " + packageName + " <command>",
  );
  return closing(code, "Run it without a command to install.", "Unknown command or option.");
}

async function checked(places: Places | string, manifest: PackageManifest, doctor: boolean) {
  const ready = report(environment(places, manifest));
  if (doctor && typeof places !== "string") await runStatus(places);
  if (doctor) return closing(ready ? 0 : 1, "Ready for Orchestra.", "Fix the items marked above.");
  if (!ready || typeof places === "string")
    return closing(1, "", "Fix the items marked above, then run install again.");
  const code = await alone(places, () => runInstall(places, manifest.version), true);
  return closing(code, "Orchestra " + manifest.version + " is installed.");
}

async function rebuilt(places: Places, version: string) {
  const code = await alone(places, () => runBuild(places));
  if (code === 0 && !orchestraLib(places, version, ["publish"]))
    warn("The library was not published to the interface. Run orchestra-lib publish later.");
  if (code === 0) publishRuns(places, version);
  if (code === 0) nextSteps(places, version, true, true);
  return closing(code, "The Orchestra button is built.");
}

async function run(command: string, manifest: PackageManifest) {
  const places = locate();
  if (command === "install" || command === "doctor")
    return checked(places, manifest, command === "doctor");
  if (typeof places === "string") return closing(2, "", places);
  if (command === "status") return closing(await runStatus(places), "Done.");
  if (command === "build-interface") return rebuilt(places, manifest.version);
  if (frontendRefused(places)) return closing(1, "", "Nothing was removed.");
  if (!(await agree("Remove Orchestra from this machine?")))
    return closing(1, "", "Nothing was removed.");
  return closing(await alone(places, () => runUninstall(places)), "Orchestra was removed.");
}

async function main() {
  const command = args.find((arg) => !arg.startsWith("--")) ?? "install";
  const manifest = manifestOf();
  await banner(manifest.version);
  if (command === "help" || flags.has("--help")) return usage(0);
  const unknown = [...flags].some(
    (flag) => !options.includes(flag) && !flag.startsWith("--payload="),
  );
  if (!commands.includes(command) || unknown) return usage(2);
  return run(command, manifest);
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    finish(error instanceof Error ? error.message : String(error), false);
    process.exitCode = 1;
  },
);
