import { ticketName } from "../t3/requests.ts";
import { castOf, delegate, question } from "./instruct.ts";
import {
  refuse,
  settle,
  type Choice,
  type ConductPorts,
  type Delegate,
  type Head,
  type Instruction,
  type Journal,
  type Refused,
  type Reply,
  type Settled,
} from "./journal.ts";
import { judged, type Verdict } from "./judge.ts";
import type { Pending } from "./runtime.ts";
import { viewOf } from "./view.ts";

export type { ConductPorts, Delegate, Instruction, Journal, Reply, ThreadView } from "./journal.ts";

function instructions(journal: Journal, pending: readonly Pending[], ports: ConductPorts) {
  const next: Instruction[] = [];
  const running: Delegate[] = [];
  const now = ports.host.now();
  for (const item of pending) {
    if (item.kind === "ask") {
      const asked = question(item);
      journal.issued[item.name] ??= { at: now, title: asked.title };
      next.push(asked);
      continue;
    }
    const instruction = delegate(journal, item, ports);
    const fresh = journal.issued[item.name] === undefined;
    if (fresh)
      journal.issued[item.name] = { at: now, task: instruction.task, ...castOf(journal, item) };
    (fresh ? next : running).push(instruction);
  }
  return { next, running };
}

function finish(journal: Journal, ports: ConductPorts): Reply {
  let settled: Settled;
  try {
    settled = settle(journal, ports.host);
  } catch (error) {
    ports.save(journal);
    return refuse("failed", error instanceof Error ? error.message : String(error));
  }
  ports.save(journal);
  const { outcome, labels } = settled;
  const head: Head = { ok: true, ticket: journal.ticket, title: labels.title };
  const publish = () => ports.publish?.(viewOf(journal, settled, ports.host.now()));
  if (outcome.state !== "waiting") {
    publish();
    return { ...head, ...outcome };
  }
  const issued = instructions(journal, outcome.pending, ports);
  ports.save(journal);
  publish();
  return { ...head, state: "waiting", ...issued };
}

function waitingFor(
  journal: Journal,
  ports: ConductPorts,
  kind: Pending["kind"],
  step: string,
): Readonly<{ found: Pending }> | Refused {
  const { outcome } = settle(journal, ports.host);
  const pending = outcome.state === "waiting" ? outcome.pending : [];
  const found = pending.find((item) => item.kind === kind && item.name === step);
  if (found) return { found };
  const names = pending.map((item) => item.name).join(", ") || "nothing";
  return {
    refusal: refuse("not-pending", "The run does not wait for " + step + ". It waits for " + names),
  };
}

function opened(ports: ConductPorts, ticket: string): Readonly<{ journal: Journal }> | Refused {
  if (!ticketName.test(ticket)) return { refusal: refuse("bad-ticket", "Invalid ticket name") };
  const journal = ports.load(ticket);
  if (!journal) return { refusal: refuse("unknown-run", "No run was started for " + ticket) };
  if (journal.ticket !== ticket)
    return { refusal: refuse("damaged-run", "The run file of " + ticket + " names another run") };
  return { journal };
}

export function start(ports: ConductPorts, ticket: string): Reply {
  if (!ticketName.test(ticket)) return refuse("bad-ticket", "Invalid ticket name");
  const found = ports.load(ticket);
  if (found && found.ticket !== ticket)
    return refuse("damaged-run", "The run file of " + ticket + " names another run");
  const journal: Journal = found ?? {
    schema: 1,
    ticket,
    startedAt: ports.host.now(),
    entries: [],
    issued: {},
  };
  return finish(journal, ports);
}

export type Source = Readonly<{ thread: string }> | Readonly<{ failed: string }>;

export function submit(ports: ConductPorts, ticket: string, step: string, source: Source): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const waiting = waitingFor(run.journal, ports, "agent", step);
  if ("refusal" in waiting) return waiting.refusal;
  const reason = "failed" in source ? source.failed.trim().slice(0, 2000) : "";
  const verdict: Verdict =
    "failed" in source
      ? { value: { outcome: "failed", reason: reason || "the conductor reported a failure" } }
      : judged(run.journal, waiting.found, source.thread, ports.thread(source.thread));
  if ("refusal" in verdict) return verdict.refusal;
  if (verdict.parent) run.journal.parent ??= verdict.parent;
  run.journal.entries.push({ name: step, value: verdict.value, at: ports.host.now() });
  return finish(run.journal, ports);
}

export type Given = Readonly<{ choice: string; reason?: string }>;

export function answer(ports: ConductPorts, ticket: string, step: string, given: Given): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const waiting = waitingFor(run.journal, ports, "ask", step);
  if ("refusal" in waiting) return waiting.refusal;
  const choices = (waiting.found.options.choices ?? []) as readonly Choice[];
  const chosen = choices.find((item) => item.value === given.choice);
  const offered = choices.map((item) => item.value).join(", ");
  if (!chosen) return refuse("bad-choice", "Choose one of: " + offered);
  const reason = chosen.requireReason ? (given.reason?.trim() ?? "") : "";
  if (chosen.requireReason && !reason)
    return refuse("reason-needed", "The choice " + chosen.value + " needs the user's reason");
  const value = {
    choice: chosen.value,
    ...(reason ? { reason } : {}),
    answeredBySession: "thread",
  };
  run.journal.entries.push({ name: step, value: { value }, at: ports.host.now() });
  return finish(run.journal, ports);
}

export const stoppedByUser = "Stopped by the user";
export const stoppedWithThread = "Stopped after its thread stopped";

export function stop(ports: ConductPorts, ticket: string, reason = stoppedByUser): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const { outcome } = settle(run.journal, ports.host);
  if (outcome.state !== "waiting")
    return refuse("not-running", "The run " + ticket + " already ended");
  run.journal.stopped = { at: ports.host.now(), reason };
  return finish(run.journal, ports);
}
