import { ticketName } from "../t3/requests.ts";
import { castOf, delegate, question } from "./instruct.ts";
import {
  refuse,
  settle,
  stoppedWithThread,
  threadName,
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
import { intakeThread, interrupted, judged, type Verdict } from "./judge.ts";
import type { Pending } from "./runtime.ts";
import { viewOf } from "./view.ts";

export type { ConductPorts, Delegate, Instruction, Journal, Reply, ThreadView } from "./journal.ts";
export { stoppedWithThread };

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
  let issued;
  try {
    settled = settle(journal, ports.host);
    if (settled.outcome.state === "waiting") {
      issued = instructions(journal, settled.outcome.pending, ports);
      journal.checkpoint = (journal.checkpoint ?? 0) + 1;
    }
  } catch (error) {
    ports.save(journal);
    return refuse("failed", error instanceof Error ? error.message : String(error));
  }
  ports.save(journal);
  const { outcome, labels } = settled;
  const head: Head = { ok: true, ticket: journal.ticket, title: labels.title };
  ports.publish?.(viewOf(journal, settled, ports.host.now()));
  if (outcome.state !== "waiting") return { ...head, ...outcome };
  if (!issued) return refuse("failed", "No pending instructions");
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

function damaged(journal: Journal, ticket: string) {
  return (
    journal?.schema !== 1 ||
    journal.ticket !== ticket ||
    !Array.isArray(journal.entries) ||
    !journal.issued ||
    typeof journal.issued !== "object" ||
    Array.isArray(journal.issued)
  );
}

function opened(ports: ConductPorts, ticket: string): Readonly<{ journal: Journal }> | Refused {
  if (!ticketName.test(ticket)) return { refusal: refuse("bad-ticket", "Invalid ticket name") };
  const journal = ports.load(ticket);
  if (journal === undefined)
    return { refusal: refuse("unknown-run", "No run was started for " + ticket) };
  if (damaged(journal, ticket))
    return { refusal: refuse("damaged-run", "Invalid or unsupported journal for " + ticket) };
  return { journal };
}

export function start(ports: ConductPorts, ticket: string): Reply {
  if (!ticketName.test(ticket)) return refuse("bad-ticket", "Invalid ticket name");
  const found = ports.load(ticket);
  if (found !== undefined && damaged(found, ticket))
    return refuse("damaged-run", "Invalid or unsupported journal for " + ticket);
  const journal: Journal = found ?? {
    schema: 1,
    retryMissingTests: true,
    confirmWriterRetry: true,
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
  if ("failed" in source && run.journal.issued[step]?.child)
    return refuse(
      "child-bound",
      "This agent already started. Reconcile its thread before retrying.",
    );
  const reason = "failed" in source ? source.failed.trim().slice(0, 2000) : "";
  const view = "thread" in source ? ports.thread(source.thread) : undefined;
  const verdict: Verdict =
    "failed" in source
      ? { value: { outcome: "failed", reason: reason || "the conductor reported a failure" } }
      : judged(run.journal, waiting.found, source.thread, view);
  if ("refusal" in verdict) return verdict.refusal;
  if (verdict.parent) run.journal.parent ??= verdict.parent;
  if ("thread" in source && interrupted(view?.status)) {
    run.journal.issued[step] = {
      ...run.journal.issued[step],
      child: source.thread,
      interrupted: true,
    };
    run.journal.stopped = { at: ports.host.now(), reason: stoppedWithThread };
    return finish(run.journal, ports);
  }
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

export function stop(
  ports: ConductPorts,
  ticket: string,
  reason = stoppedByUser,
  checkpoint?: number,
): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  if (checkpoint !== undefined && checkpoint !== (run.journal.checkpoint ?? 0))
    return refuse("stale", "The run has moved on");
  if (reason === stoppedByUser && run.journal.stopped?.reason === stoppedWithThread)
    delete run.journal.stopped;
  const { outcome } = settle(run.journal, ports.host);
  if (outcome.state !== "waiting")
    return refuse("not-running", "The run " + ticket + " already ended");
  if (reason === stoppedWithThread && outcome.pending.some((item) => item.kind === "ask"))
    return refuse("waiting-for-user", "The run is waiting for an answer");
  run.journal.stopped = { at: ports.host.now(), reason };
  return finish(run.journal, ports);
}

type Link = Readonly<{ step: string; thread: string }>;

// Record dispatch receipts without loading a child's transcript on the hot path.
// Only judged() can turn a receipt into evidence or authorize a continuation.
export function bind(ports: ConductPorts, ticket: string, links: readonly Link[]): Reply {
  const openedRun = opened(ports, ticket);
  if ("refusal" in openedRun) return openedRun.refusal;
  const { journal } = openedRun;
  const linked = { ...journal.issued };
  const finished = new Set(journal.entries.map((item) => item.name));
  if (!links.length || (journal.stopped && journal.stopped.reason !== stoppedWithThread))
    return refuse("not-pending", "No active step to link");
  for (const { step, thread } of links) {
    const issued = linked[step];
    if (!issued?.task || finished.has(step) || !threadName.test(thread))
      return refuse("not-pending", "Expected a pending step and its child thread");
    if (
      (issued.child && issued.child !== thread) ||
      Object.entries(linked).some(([name, item]) => name !== step && item.child === thread)
    )
      return refuse("wrong-child", "The child or step is already linked");
    linked[step] = { ...issued, child: thread };
  }
  ports.save({ ...journal, issued: linked });
  return { ok: true, state: "bound", ticket };
}

type Owner = Readonly<{ thread: string; project: string; mode?: string }>;

function reconcile(journal: Journal, ports: ConductPorts, item: Pending): Reply | undefined {
  const issued = journal.issued[item.name];
  if (item.kind !== "agent" || !issued?.child) return;
  const view = ports.thread(issued.child);
  const verdict = judged(journal, item, issued.child, view);
  if ("refusal" in verdict) {
    if (verdict.refusal.ok || verdict.refusal.reason !== "not-finished") return verdict.refusal;
    journal.issued[item.name] = { ...issued, interrupted: false };
    return;
  }
  if (verdict.parent) journal.parent ??= verdict.parent;
  if (interrupted(view?.status)) {
    journal.issued[item.name] = { ...issued, interrupted: true, interruptedRun: view?.latestRunId };
    return;
  }
  journal.entries.push({ name: item.name, value: verdict.value, at: ports.host.now() });
}

export function resume(ports: ConductPorts, ticket: string, owner: Owner): Reply {
  const run = opened(ports, ticket);
  if ("refusal" in run) return run.refusal;
  const { journal } = run;
  const intake = journal.entries.find((e) => e.name === "intake")?.value as
    { project?: string; runtimeMode?: string } | undefined;
  const parent = journal.parent ?? intakeThread(journal);
  if (
    !threadName.test(owner.thread) ||
    owner.thread === "new" ||
    (parent && parent !== owner.thread) ||
    intake?.project !== owner.project
  )
    return refuse("wrong-owner", "Resume from the original thread and project folder");
  if (intake.runtimeMode && intake.runtimeMode !== owner.mode)
    return refuse("wrong-mode", "Restore the thread's original permission mode to resume");
  if (journal.stopped && journal.stopped.reason !== stoppedWithThread)
    return refuse("not-running", "This run has ended");
  if (journal.stopped) {
    journal.pausedMs = (journal.pausedMs ?? 0) + Math.max(0, ports.host.now() - journal.stopped.at);
    delete journal.stopped;
  }
  journal.parent = owner.thread;
  const { outcome } = settle(journal, ports.host);
  if (outcome.state !== "waiting") return refuse("not-running", "This run has ended");
  if (!parent && !outcome.pending.some((item) => journal.issued[item.name]?.child))
    return refuse("unknown-parent", "Recover the original child thread before resuming this draft");
  for (const item of outcome.pending) {
    const refusal = reconcile(journal, ports, item);
    if (refusal) return refusal;
  }
  return finish(journal, ports);
}
