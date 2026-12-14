import type { DefectTransaction } from "../../src/application/record-defects.ts";
import type { GroupTransaction } from "../../src/application/join-tests.ts";
import type { Intent } from "../../src/application/ports/journal.ts";
import type {
  RecordedRound,
  ReviewTransaction,
  ScoredFinding,
} from "../../src/application/review-revision.ts";
import type { Journey, JourneyTransaction } from "../../src/application/test-revision.ts";
import type { Defect } from "../../src/domain/defect-decisions.ts";
import type { Observation } from "../../src/domain/issues.ts";
import type { TestGroup } from "../../src/domain/test-group.ts";

type Rows = {
  journey?: Journey;
  groups: Record<string, TestGroup>;
  observations: Record<string, Observation[]>;
  defects: Record<string, Defect[]>;
  rounds: RecordedRound[];
  scores: Record<string, ScoredFinding[]>;
  intents: Intent[];
};

export function renameJourney(baseline = "H0") {
  let rows: Rows = {
    groups: {},
    observations: {},
    defects: {},
    rounds: [],
    scores: {},
    intents: [],
  };
  let lock: Promise<unknown> = Promise.resolve();
  let crash: ((committed: Rows) => boolean) | undefined;
  const ours = (projectId: string, runId = "run") => projectId === "P1" && runId === "run";
  function store<Tx>(make: (draft: Rows) => Tx) {
    return {
      transact: <T>(work: (tx: Tx) => Promise<T>): Promise<T> => {
        const run = lock.then(async () => {
          const draft = structuredClone(rows);
          const result = await work(make(draft));
          rows = draft;
          if (crash?.(draft)) {
            crash = undefined;
            throw new Error("restart after commit");
          }
          return result;
        });
        lock = run.catch(() => undefined);
        return run;
      },
    };
  }
  const shared = (draft: Rows) => ({
    group: (p: string, id: string) => (ours(p) ? draft.groups[id] : undefined),
    enqueue: (_p: string, intent: Intent) => void draft.intents.push(intent),
  });
  return {
    journeys: store<JourneyTransaction>((draft) => ({
      ...shared(draft),
      journey: (p, r) => (ours(p, r) ? draft.journey : undefined),
      save: (_p, journey) => void (draft.journey = journey),
      saveGroup: (_p, group) => void (draft.groups[group.groupId] = group),
    })),
    groups: store<GroupTransaction>((draft) => ({
      ...shared(draft),
      save: (_p, group) => void (draft.groups[group.groupId] = group),
    })),
    defects: store<DefectTransaction>((draft) => ({
      ...shared(draft),
      observations: (p, id) => (ours(p) ? (draft.observations[id] ?? []) : []),
      defects: (p, id) => (ours(p) ? draft.defects[id] : undefined),
      save: (_p, id, defects) => void (draft.defects[id] = [...defects]),
    })),
    reviews: store<ReviewTransaction>((draft) => ({
      enqueue: shared(draft).enqueue,
      baseline: (p, r) => (ours(p, r) ? baseline : undefined),
      head: (p, r) => (ours(p, r) ? draft.journey?.commitChain.at(-1) : undefined),
      rounds: (p, r) => (ours(p, r) ? draft.rounds : []),
      scores: (p, r, id) => (ours(p, r) ? draft.scores[id] : undefined),
      save: (_p, _r, recorded) => void draft.rounds.push(recorded),
      started: (p, r, at) => ours(p, r) && draft.intents.some((i) => i.id === "test:" + at),
    })),
    rows: () => structuredClone(rows),
    observe: (groupId: string, observations: Observation[]) =>
      void (rows.observations[groupId] = observations),
    score: (artifactId: string, required: Record<string, boolean>) =>
      void (rows.scores[artifactId] = Object.entries(required).map(([id, r]) => ({
        id,
        required: r,
      }))),
    restartAfterCommit: (when: (committed: Rows) => boolean = () => true) => void (crash = when),
  };
}
