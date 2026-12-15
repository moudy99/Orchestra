import { spawnSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import {
  answer,
  start,
  submit,
  type ConductPorts,
  type Journal,
  type Reply,
  type ThreadView,
} from "../../src/adapters/conductor/conduct.ts";
import { indexOf, isRunView, type RunView } from "../../src/adapters/conductor/view.ts";
import { containsCommit, resolveCommit, workingState } from "../../src/adapters/git/head.ts";
import { unlinkedPath } from "../../src/adapters/library/io.ts";
import { nodeFileIo } from "../../src/adapters/library/node-io.ts";
import { interfaceMarker } from "../../src/adapters/library/publish.ts";
import type { StoredRevision } from "../../src/application/library.ts";
import { requestReader, ticketName } from "../../src/adapters/t3/requests.ts";
import { orchestraHome } from "./env.ts";

const threadName = /^[A-Za-z0-9][A-Za-z0-9:%._-]{0,399}$/;
const reasonLimit = 64 * 1024;
const staleLockMs = 5 * 60_000;
const lockWaitMs = 90_000;
const shownRuns = 50;
const viewSuffix = ".view.json";
const usage =
  "Usage: orchestra-run start TICKET | submit TICKET STEP --thread THREAD | submit TICKET STEP --failed [--reason-file PATH] | answer TICKET STEP CHOICE [--reason-file PATH] | publish";

function writeText(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  const draft = path + ".tmp-" + process.pid;
  writeFileSync(draft, text, "utf8");
  renameSync(draft, path);
}

function readJson(path: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  return JSON.parse(text) as unknown;
}

function pause(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

class Busy extends Error {}

function alive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}

function stale(path: string) {
  const found = lstatSync(path, { throwIfNoEntry: false });
  if (found === undefined) return false;
  if (Date.now() - found.mtimeMs > staleLockMs) return true;
  const owner = Number(readFileSync(path, "utf8"));
  return Number.isInteger(owner) && owner > 0 && !alive(owner);
}

function locked<A>(path: string, work: () => A): A {
  mkdirSync(dirname(path), { recursive: true });
  const deadline = Date.now() + lockWaitMs;
  for (;;) {
    try {
      writeFileSync(path, String(process.pid), { flag: "wx" });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (stale(path)) rmSync(path, { force: true });
      else if (Date.now() > deadline)
        throw new Busy("Another Orchestra command holds this run", { cause: error });
      else pause(100);
    }
  }
  try {
    return work();
  } finally {
    rmSync(path, { force: true });
  }
}

function t3Path() {
  return process.env.T3CODE_CLI_PATH ?? join(homedir(), ".t3", "bin", "t3.cmd");
}

type Shown = Readonly<{
  thread?: Readonly<{
    status?: string;
    providerInstanceId?: string | null;
    model?: string | null;
    parentThreadId?: string | null;
    relationshipToParent?: string | null;
  }>;
  messages?: readonly Readonly<{ role?: string; text?: string }>[];
}>;

function shown(id: string): Shown | undefined {
  const line = '"' + t3Path() + '" thread show "%ORCHESTRA_THREAD%" --json --messages 100000';
  const result = spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", '"' + line + '"'], {
    windowsVerbatimArguments: true,
    windowsHide: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60_000,
    env: { ...process.env, ORCHESTRA_THREAD: id },
  });
  if (result.status !== 0) return undefined;
  try {
    return JSON.parse(result.stdout) as Shown;
  } catch {
    return undefined;
  }
}

function showThread(id: string): ThreadView | undefined {
  if (!threadName.test(id)) return undefined;
  const found = shown(id);
  if (!found?.thread?.status) return undefined;
  const messages = found.messages ?? [];
  return {
    status: found.thread.status,
    providerInstanceId: found.thread.providerInstanceId ?? null,
    model: found.thread.model ?? null,
    parentThreadId: found.thread.parentThreadId ?? null,
    relationship: found.thread.relationshipToParent ?? null,
    task: messages.find((message) => message.role === "user")?.text ?? "",
    text: messages.findLast((message) => message.role === "assistant")?.text ?? "",
  };
}

function storedViews(runs: string) {
  if (!existsSync(runs)) return [];
  return readdirSync(runs)
    .filter((name) => name.endsWith(viewSuffix))
    .flatMap((name) => {
      const view = readJson(join(runs, name));
      return isRunView(view) ? [view] : [];
    });
}

function interfaceFolders(home: string) {
  const root = join(home, "interface");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .map((name) => join(root, name))
    .filter((folder) => existsSync(join(folder, interfaceMarker)));
}

function publishRuns(home: string, changed?: RunView) {
  const runs = join(home, "data", "runs");
  if (changed) writeText(join(runs, changed.ticket + viewSuffix), JSON.stringify(changed));
  const views = storedViews(runs);
  const index = indexOf(views, shownRuns);
  const shown = new Set(index.runs.map((run) => run.ticket));
  for (const folder of interfaceFolders(home)) {
    const target = unlinkedPath(folder, join(folder, "orchestra", "runs"), nodeFileIo);
    for (const view of views)
      if (shown.has(view.ticket) && (!changed || view.ticket === changed.ticket))
        writeText(join(target, view.ticket + ".json"), JSON.stringify(view));
    writeText(join(folder, "orchestra", "runs.json"), JSON.stringify(index));
    if (changed) continue;
    for (const name of readdirSync(target))
      if (!shown.has(name.replace(/\.json$/, ""))) rmSync(join(target, name), { force: true });
  }
}

function published(home: string, view?: RunView) {
  try {
    publishRuns(home, view);
    return true;
  } catch (error) {
    process.stderr.write("Orchestra could not publish the run list: " + String(error) + "\n");
    return false;
  }
}

function ports(home: string, ticket: string): ConductPorts {
  const runs = join(home, "data", "runs");
  const index = join(home, "data", "orchestrations", "library.json");
  const library = (id: string, revision: number) => {
    const stored = readJson(index) as { revisions?: StoredRevision[] } | undefined;
    return stored?.revisions?.find((r) => r.workflowId === id && r.revision === revision);
  };
  return {
    host: {
      read: requestReader(join(home, "data", "requests")),
      library,
      commit: resolveCommit,
      contains: containsCommit,
      state: workingState,
      now: () => Date.now(),
    },
    load: () => readJson(join(runs, ticket + ".json")) as Journal | undefined,
    save: (journal) => writeText(join(runs, ticket + ".json"), JSON.stringify(journal, null, 1)),
    writeTask: (_ticket, step, text) => {
      const path = join(runs, ticket, step.replace(/[^A-Za-z0-9-]/g, "_") + ".md");
      writeText(path, text);
      return path;
    },
    thread: showThread,
    publish: (view) => void published(home, view),
  };
}

function flag(args: readonly string[], name: string) {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
}

function reasonOf(args: readonly string[]) {
  const file = flag(args, "--reason-file");
  if (file === undefined) return undefined;
  if (lstatSync(file).size > reasonLimit) throw new Error("The reason file is larger than 64 KiB");
  return readFileSync(file, "utf8");
}

function run(args: readonly string[]): Reply {
  const [command, ticket, step, choice] = args;
  const home = orchestraHome();
  if (command === "publish")
    return published(home)
      ? { ok: true, ticket: "", title: "", state: "completed", result: "published" }
      : { ok: false, reason: "failed", message: "The run list could not be published" };
  if (!ticket || !ticketName.test(ticket))
    return { ok: false, reason: ticket ? "bad-ticket" : "usage", message: usage };
  const wired = ports(home, ticket);
  return locked(join(home, "data", "runs", ticket + ".lock"), () => {
    if (command === "start") return start(wired, ticket);
    const thread = flag(args, "--thread");
    if (command === "submit" && step && thread) return submit(wired, ticket, step, { thread });
    if (command === "submit" && step && args.includes("--failed"))
      return submit(wired, ticket, step, { failed: reasonOf(args) ?? "" });
    if (command === "answer" && step && choice) {
      const reason = reasonOf(args);
      return answer(wired, ticket, step, { choice, ...(reason === undefined ? {} : { reason }) });
    }
    return { ok: false, reason: "usage", message: usage };
  });
}

function main() {
  let reply: Reply;
  try {
    reply = run(process.argv.slice(2));
  } catch (error) {
    reply = {
      ok: false,
      reason: error instanceof Busy ? "busy" : "failed",
      message: String(error),
    };
  }
  process.stdout.write(JSON.stringify(reply, null, 2) + "\n");
  process.exitCode = reply.ok ? 0 : 1;
}

main();
