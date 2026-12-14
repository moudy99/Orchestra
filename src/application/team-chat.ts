import type { Destination } from "../domain/binding.ts";

type Source = Readonly<{ visitId: string; assignmentId: string; attemptId: string }>;
export type ActivityEvent =
  | (Source & Readonly<{ kind: "attempt"; roleName: string; requestedModel: Destination }>)
  | (Source & Readonly<{ kind: "verified"; actualModel: Destination }>)
  | (Source & Readonly<{ kind: "message"; eventId: string; text: string; final: boolean }>);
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

type Attempt = { -readonly [K in keyof AttemptView]: AttemptView[K] } & { messages: string[] };
type Specialist = { -readonly [K in keyof SpecialistView]: SpecialistView[K] } & {
  attempts: Attempt[];
};

function keyOf(...parts: readonly string[]) {
  return JSON.stringify(parts);
}

function record(attempt: Attempt, event: Exclude<ActivityEvent, { kind: "attempt" }>) {
  if (event.kind === "verified") attempt.actualModel = { ...event.actualModel };
  else if (event.final) attempt.finalResponse = event.text;
  else attempt.messages.push(event.text);
}

function open(
  specialists: Map<string, Specialist>,
  event: Extract<ActivityEvent, { kind: "attempt" }>,
): Attempt {
  const attempt: Attempt = {
    attemptId: event.attemptId,
    requestedModel: { ...event.requestedModel },
    actualModel: "unknown",
    messages: [],
  };
  const owner = keyOf(event.visitId, event.assignmentId);
  const { assignmentId, visitId, roleName, attemptId } = event;
  const prior = specialists.get(owner);
  if (prior) prior.attempts.push(attempt);
  specialists.set(owner, {
    assignmentId,
    visitId,
    roleName,
    current: attemptId,
    attempts: prior?.attempts ?? [attempt],
  });
  return attempt;
}

export function projectChat(events: readonly ActivityEvent[]): readonly SpecialistView[] {
  const specialists = new Map<string, Specialist>();
  const attempts = new Map<string, Attempt>();
  const delivered = new Set<string>();
  for (const event of events) {
    const at = keyOf(event.visitId, event.assignmentId, event.attemptId);
    if (event.kind === "attempt") {
      if (!attempts.has(at)) attempts.set(at, open(specialists, event));
      continue;
    }
    const attempt = attempts.get(at);
    if (!attempt) continue;
    if (event.kind === "message") {
      const id = keyOf(at, event.eventId);
      if (delivered.has(id)) continue;
      delivered.add(id);
    }
    record(attempt, event);
  }
  return [...specialists.values()];
}
