import type { Change, Journal, TransitionReceipt } from "../../src/application/ports/journal.ts";
import { genesis, prepare } from "../../src/application/run.ts";
import type { OwnerCapability } from "../../src/application/select-owner.ts";

export type Candidate = Readonly<{ journal: Journal; close(): void }>;

const D = "sha256:" + "c".repeat(64);
const started: Change = { type: "started", cursor: "interview" };

async function step(
  journal: Journal,
  runId: string,
  requestKey: string,
  change = started,
  stale = false,
) {
  const state = (stale ? undefined : await journal.read("P", runId)) ?? genesis("P", runId);
  const { next, events } = prepare(state, [change]);
  const receipt: TransitionReceipt = {
    projectId: "P",
    actorId: "owner",
    requestKey,
    digest: D,
    runId,
    version: next.version,
    sequence: next.sequence,
  };
  return journal.commit(state.version, next, events, receipt);
}

async function conditionalWrites({ journal }: Candidate) {
  const first = await step(journal, "cw", "cw-1");
  const stale = await step(journal, "cw", "cw-2", started, true);
  return first === "committed" && stale === "version-conflict";
}

async function transactions({ journal }: Candidate) {
  await step(journal, "tx-a", "tx-shared");
  const before = await journal.read("P", "tx-b");
  const collided = await step(journal, "tx-b", "tx-shared");
  const after = await journal.read("P", "tx-b");
  const events = await journal.events("P", "tx-b");
  return collided === "version-conflict" && before === after && events.length === 0;
}

async function orderedScan({ journal }: Candidate) {
  await step(journal, "scan", "scan-1");
  await step(journal, "scan", "scan-2", { type: "asked", question: "Q" });
  await step(journal, "scan", "scan-3", { type: "answered" });
  const events = await journal.events("P", "scan");
  return events.map((e) => e.sequence).join() === "1,2,3";
}

async function contention(open: () => Candidate) {
  const [a, b] = [open(), open()];
  try {
    const outcomes = await Promise.all([
      step(a.journal, "race", "a"),
      step(b.journal, "race", "b"),
    ]);
    return outcomes.filter((o) => o === "committed").length === 1;
  } finally {
    a.close();
    b.close();
  }
}

async function restart(open: () => Candidate) {
  const before = open();
  await step(before.journal, "restart", "restart-1");
  const state = JSON.stringify(await before.journal.read("P", "restart"));
  before.close();
  const after = open();
  try {
    const receipt = await after.journal.receipt("P", "owner", "restart-1");
    return JSON.stringify(await after.journal.read("P", "restart")) === state && !!receipt;
  } finally {
    after.close();
  }
}

export async function proveJournal(
  open: () => Candidate,
): Promise<Partial<Record<OwnerCapability, boolean>>> {
  const candidate = open();
  try {
    return {
      "conditional-writes": await conditionalWrites(candidate),
      transactions: await transactions(candidate),
      "ordered-scan": await orderedScan(candidate),
      contention: await contention(open),
      restart: await restart(open),
    };
  } finally {
    candidate.close();
  }
}
