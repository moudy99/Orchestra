import { canonical } from "../domain/canonical.ts";
import type { JournalEvent, RunState } from "./ports/journal.ts";
import { fold } from "./run.ts";

export type RunView = Readonly<{ state: RunState; seen: ReadonlyMap<number, string> }>;
export type Applied =
  | Readonly<{ kind: "applied"; view: RunView }>
  | Readonly<{ kind: "ignored" | "early" }>
  | Readonly<{ kind: "conflict"; sequence: number }>;

export function hydrate(state: RunState): RunView {
  return { state, seen: new Map() };
}

export function applyNext(view: RunView, event: JournalEvent, keep: number): Applied {
  const { sequence } = event;
  if (event.runId !== view.state.runId) return { kind: "ignored" };
  const digest = canonical(event);
  if (sequence <= view.state.sequence) {
    const known = view.seen.get(sequence);
    return known === undefined || known === digest
      ? { kind: "ignored" }
      : { kind: "conflict", sequence };
  }
  if (sequence > view.state.sequence + 1) return { kind: "early" };
  const seen = new Map(view.seen).set(sequence, digest);
  seen.delete(sequence - keep);
  return { kind: "applied", view: { state: fold(view.state, [event]), seen } };
}
