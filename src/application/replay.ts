import { decide, newRun, type Event } from "../domain/decisions.ts";
import type { TeamPolicy } from "../domain/team.ts";

// Events arrive in order. Stop at the first ambiguous or unsafe result.
export function replay(team: TeamPolicy, events: Iterable<Event | null>) {
  const run = newRun(team.entry);
  const { limits } = team;
  const result = (status: "waiting" | "paused" | "completed", reason = "") => ({
    status,
    reason,
    current: run.current,
    trace: run.trace,
    head: run.head,
    reviews: run.reviews,
    bugs: run.bugs,
    fixes: run.fixes,
  });
  const pause = (reason: string) => result("paused", reason);
  for (const event of events) {
    if (run.current === "completed") return pause("extra input after completion");
    if (run.trace.length >= limits.maxSteps) return pause("step limit");
    if (!event || event.step !== run.current) return pause("invalid or unexpected event");
    run.elapsed += event.minutes;
    if (run.elapsed > limits.runMinutes || event.minutes > limits.stepMinutes)
      return pause("timeout");
    const step = team.steps.find((s) => s.id === run.current);
    if (!step) return pause("unknown step");
    const decision = decide(run, event, team, step.agents);
    if ("pause" in decision) return pause(decision.pause);
    run.trace.push(run.current);
    run.current = step.next[decision.outcome];
  }
  return result(run.current === "completed" ? "completed" : "waiting");
}
