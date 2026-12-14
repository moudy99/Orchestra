import type { Destination } from "../domain/binding.ts";

export type ActivityEvent =
  | Readonly<{
      kind: "attempt";
      visitId: string;
      assignmentId: string;
      attemptId: string;
      roleName: string;
      requestedModel: Destination;
    }>
  | Readonly<{ kind: "verified"; attemptId: string; actualModel: Destination }>
  | Readonly<{ kind: "message"; attemptId: string; text: string; final: boolean }>;
export type AttemptView = Readonly<{
  attemptId: string;
  requestedModel: Destination;
  actualModel: Destination | "unknown";
  messages: readonly string[];
  finalResponse?: string;
}>;
export type SpecialistView = Readonly<{
  assignmentId: string;
  visitId: string;
  roleName: string;
  current: string;
  attempts: readonly AttemptView[];
}>;

type Mutable = { -readonly [K in keyof AttemptView]: AttemptView[K] } & { messages: string[] };

function attemptOf(event: Extract<ActivityEvent, { kind: "attempt" }>): Mutable {
  return {
    attemptId: event.attemptId,
    requestedModel: { ...event.requestedModel },
    actualModel: "unknown",
    messages: [],
  };
}

export function projectChat(events: readonly ActivityEvent[]): readonly SpecialistView[] {
  const specialists = new Map<string, SpecialistView & { attempts: Mutable[] }>();
  const attempts = new Map<string, Mutable>();
  for (const event of events) {
    if (event.kind === "attempt") {
      if (attempts.has(event.attemptId)) continue;
      const attempt = attemptOf(event);
      attempts.set(event.attemptId, attempt);
      const prior = specialists.get(event.assignmentId);
      specialists.set(event.assignmentId, {
        assignmentId: event.assignmentId,
        visitId: event.visitId,
        roleName: event.roleName,
        current: event.attemptId,
        attempts: [...(prior?.attempts ?? []), attempt],
      });
      continue;
    }
    const attempt = attempts.get(event.attemptId);
    if (!attempt) continue;
    if (event.kind === "verified") attempt.actualModel = { ...event.actualModel };
    else if (event.final) attempt.finalResponse = event.text;
    else attempt.messages.push(event.text);
  }
  return [...specialists.values()];
}
