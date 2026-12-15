import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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
import { containsCommit, resolveCommit, workingState } from "../../src/adapters/git/head.ts";
import type { StoredRevision } from "../../src/application/library.ts";
import { requestReader } from "../../src/adapters/t3/requests.ts";
import { orchestraHome } from "./env.ts";

const threadName = /^[A-Za-z0-9:%._-]{1,400}$/;
const usage =
  "Usage: orchestra-run start TICKET | submit TICKET STEP --thread THREAD | submit TICKET STEP --failed REASON | answer TICKET STEP CHOICE [--reason TEXT | --reason-file PATH]";

function writeText(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  const draft = path + ".tmp-" + process.pid;
  writeFileSync(draft, text, "utf8");
  renameSync(draft, path);
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    return undefined;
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

function showThread(id: string): ThreadView | undefined {
  if (!threadName.test(id)) return undefined;
  const line = '"' + t3Path() + '" thread show "' + id + '" --json --messages 4';
  const result = spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", '"' + line + '"'], {
    windowsVerbatimArguments: true,
    windowsHide: true,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 60_000,
  });
  if (result.status !== 0) return undefined;
  const shown = JSON.parse(result.stdout) as Shown;
  if (!shown.thread?.status) return undefined;
  const last = (shown.messages ?? []).findLast((message) => message.role === "assistant");
  return {
    status: shown.thread.status,
    providerInstanceId: shown.thread.providerInstanceId ?? null,
    model: shown.thread.model ?? null,
    parentThreadId: shown.thread.parentThreadId ?? null,
    relationship: shown.thread.relationshipToParent ?? null,
    text: last?.text ?? "",
  };
}

function ports(home: string): ConductPorts {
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
    load: (ticket) => readJson(join(runs, ticket + ".json")) as Journal | undefined,
    save: (journal) =>
      writeText(join(runs, journal.ticket + ".json"), JSON.stringify(journal, null, 1)),
    writeTask: (ticket, step, text) => {
      const path = join(runs, ticket, step.replace(/[^A-Za-z0-9-]/g, "_") + ".md");
      writeText(path, text);
      return path;
    },
    thread: showThread,
  };
}

function flag(args: readonly string[], name: string) {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
}

function reasonOf(args: readonly string[]) {
  const file = flag(args, "--reason-file");
  return file === undefined ? flag(args, "--reason") : readFileSync(file, "utf8");
}

function run(args: readonly string[]): Reply {
  const [command, ticket, step, choice] = args;
  const wired = ports(orchestraHome());
  if (command === "start" && ticket) return start(wired, ticket);
  if (command === "submit" && ticket && step) {
    const thread = flag(args, "--thread");
    const failed = flag(args, "--failed");
    if (thread) return submit(wired, ticket, step, { thread });
    if (failed) return submit(wired, ticket, step, { failed });
  }
  if (command === "answer" && ticket && step && choice) {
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
    reply = { ok: false, reason: "failed", message: String(error) };
  }
  process.stdout.write(JSON.stringify(reply, null, 2) + "\n");
  process.exitCode = reply.ok ? 0 : 1;
}

main();
