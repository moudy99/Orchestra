import { spawnSync } from "node:child_process";
import { lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import {
  answer,
  bind,
  resume,
  start,
  stop,
  stoppedByUser,
  stoppedWithThread,
  submit,
  type ConductPorts,
  type Journal,
  type Reply,
  type ThreadView,
} from "../../src/adapters/conductor/conduct.ts";
import { threadName } from "../../src/adapters/conductor/journal.ts";
import {
  publishRuns,
  readJson,
  taskPath,
  writeText,
} from "../../src/adapters/conductor/publish.ts";
import type { RunView } from "../../src/adapters/conductor/view.ts";
import {
  containsCommit,
  insideRepository,
  resolveCommit,
  workingState,
} from "../../src/adapters/git/head.ts";
import type { StoredRevision } from "../../src/application/library.ts";
import { requestReader, ticketName } from "../../src/adapters/t3/requests.ts";
import { orchestraHome } from "./env.ts";
import { stale } from "./lock.ts";

const reasonLimit = 64 * 1024;
const lockWaitMs = 90_000;
const usage =
  "Usage: orchestra-run start TICKET | bind TICKET STEP THREAD [STEP THREAD ...] | resume TICKET --thread THREAD [--mode MODE] | submit TICKET STEP --thread THREAD | submit TICKET STEP --failed [--reason-file PATH] | answer TICKET STEP CHOICE [--reason-file PATH] | stop TICKET [--thread-idle --checkpoint N] | publish";

function pause(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

class Busy extends Error {}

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
  return (
    process.env.T3CODE_CLI_PATH ??
    join(homedir(), ".t3", "bin", process.platform === "win32" ? "t3.cmd" : "t3")
  );
}

type Shown = Readonly<{
  thread?: Readonly<{
    status?: string;
    latestRunId?: string;
    runtimeMode?: string;
    providerInstanceId?: string | null;
    model?: string | null;
    parentThreadId?: string | null;
    relationshipToParent?: string | null;
  }>;
  messages?: readonly Readonly<{ role?: string; text?: string; runId?: string }>[];
}>;

type ShownSpawnResult = Readonly<{ status: number | null; stdout: string }>;

function parseShown(result: ShownSpawnResult): Shown | undefined {
  if (result.status !== 0) return undefined;
  try {
    return JSON.parse(result.stdout) as Shown;
  } catch {
    return undefined;
  }
}

function shown(id: string): Shown | undefined {
  if (process.platform === "win32") {
    const line = '"' + t3Path() + '" thread show "%ORCHESTRA_THREAD%" --json --messages 100000';
    const result = spawnSync(
      process.env.ComSpec ?? "cmd.exe",
      ["/d", "/s", "/c", '"' + line + '"'],
      {
        windowsVerbatimArguments: true,
        windowsHide: true,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        timeout: 60_000,
        env: { ...process.env, ORCHESTRA_THREAD: id },
      },
    );
    return parseShown(result);
  }
  const result = spawnSync(t3Path(), ["thread", "show", id, "--json", "--messages", "100000"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60_000,
  });
  return parseShown(result);
}

function showThread(id: string): ThreadView | undefined {
  if (!threadName.test(id)) return undefined;
  const found = shown(id);
  if (!found?.thread?.status) return undefined;
  const messages = found.messages ?? [];
  const { latestRunId, runtimeMode } = found.thread;
  return {
    status: found.thread.status,
    latestRunId,
    runtimeMode,
    providerInstanceId: found.thread.providerInstanceId ?? null,
    model: found.thread.model ?? null,
    parentThreadId: found.thread.parentThreadId ?? null,
    relationship: found.thread.relationshipToParent ?? null,
    task: messages.find((message) => message.role === "user")?.text ?? "",
    text:
      messages.findLast(
        (message) =>
          message.role === "assistant" && (!latestRunId || message.runId === latestRunId),
      )?.text ?? "",
  };
}

function published(home: string, view?: RunView) {
  try {
    locked(join(home, "data", "runs", ".publish.lock"), () => publishRuns(home, view));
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
      repository: insideRepository,
      now: () => Date.now(),
    },
    load: () => readJson(join(runs, ticket + ".json")) as Journal | undefined,
    save: (journal) => writeText(join(runs, ticket + ".json"), JSON.stringify(journal, null, 1)),
    writeTask: (_ticket, step, text) => {
      const path = taskPath(runs, ticket, step);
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
  const [command, ticket] = args;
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
    if (command === "stop")
      return stop(
        wired,
        ticket,
        args.includes("--thread-idle") ? stoppedWithThread : stoppedByUser,
        args.includes("--checkpoint") ? Number(flag(args, "--checkpoint")) : undefined,
      );
    return dispatch(wired, args);
  });
}

function dispatch(wired: ConductPorts, args: readonly string[]): Reply {
  const [command, ticket, step, choice] = args;
  const thread = flag(args, "--thread");
  if (command === "resume" && thread)
    return resume(wired, ticket, { thread, project: process.cwd(), mode: flag(args, "--mode") });
  if (command === "bind" && step && choice && args.length % 2 === 0) {
    const links = [];
    for (let i = 2; i < args.length; i += 2) links.push({ step: args[i], thread: args[i + 1] });
    return bind(wired, ticket, links);
  }
  if (command === "submit" && step && thread) return submit(wired, ticket, step, { thread });
  if (command === "submit" && step && args.includes("--failed"))
    return submit(wired, ticket, step, { failed: reasonOf(args) ?? "" });
  if (command === "answer" && step && choice) {
    const reason = reasonOf(args);
    return answer(wired, ticket, step, { choice, ...(reason === undefined ? {} : { reason }) });
  }
  return { ok: false, reason: "usage", message: usage };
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
