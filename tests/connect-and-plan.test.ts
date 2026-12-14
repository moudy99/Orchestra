import assert from "node:assert/strict";
import test from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import { decodePlan } from "../src/adapters/contracts/plan.ts";
import { publishDraft, type InterviewStore, type Presented } from "../src/application/interview.ts";
import { recordPlan, type PlanStore, type RecordedPlan } from "../src/application/record-plan.ts";
import { decideAnswer } from "../src/domain/approval.ts";
import type { Plan, PlanScope, PlanTask } from "../src/domain/plan.ts";
import type { Draft } from "../src/domain/requirements.ts";

type State = {
  presented?: Presented;
  answered: string[];
  approved?: PlanScope;
  plan?: RecordedPlan;
  intents: string[];
};

function scopeStore() {
  let state: State = { answered: [], intents: [] };
  const transact = <T>(work: (draft: State) => T): T => {
    const draft = structuredClone(state);
    const result = work(draft);
    state = draft;
    return result;
  };
  const interview: InterviewStore = {
    transact: (work) =>
      transact((draft) =>
        work({
          owner: (_p, runId) => (runId === "R" ? "owner" : undefined),
          current: () => draft.presented,
          answered: () => draft.answered,
          publish(next) {
            draft.presented = next;
            draft.approved = undefined;
          },
        }),
      ),
  };
  const plans: PlanStore = {
    transact: (work) =>
      transact((draft) =>
        work({
          approved: () => draft.approved,
          plan: () => draft.plan,
          record(_p, _r, recorded) {
            draft.plan = recorded;
            draft.intents.push("implement/" + recorded.plan.planId);
          },
        }),
      ),
  };
  return {
    interview,
    plans,
    state: () => structuredClone(state),
    set: (change: Partial<State>) => void (state = { ...state, ...change }),
  };
}

const digest = (draft: Draft) => sha256(JSON.stringify(draft));
const ctx = { projectId: "P", actorId: "owner" };
const c = (id: string, expected: string) => ({ id, expected });
const d1: Draft = {
  draftId: "D1",
  goal: "Rename projects",
  criteria: [c("C1", "A project can be renamed"), c("C2", "The old name is kept in history")],
  assumptions: [],
  unresolved: ["collision"],
};
const d2: Draft = {
  ...d1,
  draftId: "D2",
  criteria: [...d1.criteria, c("C3", "Names are unique within the project")],
  unresolved: [],
};
const revise = (store: ReturnType<typeof scopeStore>, draft: Draft) =>
  publishDraft(store.interview, { projectId: "P", runId: "R", draft }, digest);
const answer = (presented: Presented, choice: "approve" | "revise") => ({
  requestId: "q-" + presented.question.id,
  runId: "R",
  questionId: presented.question.id,
  expectedVersion: presented.question.version,
  draftDigest: presented.question.digest,
  choice,
  feedback: "Names must be unique within the project",
});

function interviewed() {
  const store = scopeStore();
  const first = revise(store, d1);
  assert.ok(first.ok);
  assert.equal(
    decideAnswer(ctx, first.presented.question, answer(first.presented, "revise")).ok,
    true,
  );
  store.set({ answered: ["collision"] });
  return { store, first: first.presented };
}

test("US4 a revision shows the new criterion and asks nothing already answered", () => {
  const { store } = interviewed();
  assert.deepEqual(revise(store, { ...d2, unresolved: ["collision"] }), {
    ok: false,
    reason: "repeated-question",
  });
  const second = revise(store, d2);
  assert.ok(second.ok);
  assert.deepEqual(second.presented.changes, { added: ["C3"], changed: [], removed: [] });
  assert.equal(second.presented.question.version, 2);
  assert.deepEqual(revise(store, d2), { ...second, replayed: true });
  assert.equal(second.presented.question.ownerId, "owner");
  const other = publishDraft(store.interview, { projectId: "P", runId: "R2", draft: d1 }, digest);
  assert.deepEqual(other, { ok: false, reason: "denied" });
});

test("US5 an answer to the obsolete draft is refused and D2 stays current", () => {
  for (let run = 0; run < 2; run++) {
    const { store, first } = interviewed();
    const second = revise(store, d2);
    assert.ok(second.ok);
    const current = store.state().presented?.question;
    assert.deepEqual(decideAnswer(ctx, current, answer(first, "approve")), {
      ok: false,
      reason: "stale",
    });
    assert.equal(store.state().presented?.draft.draftId, "D2");
    assert.deepEqual(decideAnswer(ctx, current, answer(second.presented, "approve")).ok, true);
  }
});

test("US6 removed and changed criteria are visible and approval does not transfer", () => {
  const { store } = interviewed();
  const second = revise(store, d2);
  assert.ok(second.ok);
  store.set({ approved: scope });
  const d3 = { ...d2, draftId: "D3", criteria: [d1.criteria[0], c("C3", "Names are unique")] };
  const third = revise(store, d3);
  assert.ok(third.ok);
  assert.deepEqual(third.presented.changes, { added: [], changed: ["C3"], removed: ["C2"] });
  assert.equal(store.state().approved, undefined);
  const late = answer(second.presented, "approve");
  assert.equal(decideAnswer(ctx, third.presented.question, late).ok, false);
  assert.deepEqual(recordPlan(store.plans, "P", "R", plan()), {
    ok: false,
    reason: "not-approved",
  });
});

const scopeDigest = "sha256:" + "a".repeat(64);
const parent = "0".repeat(40);
const issues = [
  { id: "D:review/1", score: 8 },
  { id: "D:review/2", score: 5 },
];
const scope: PlanScope = {
  scopeDigest,
  parent,
  criterionIds: ["C1", "C2", "C3"],
  requiredIssueIds: issues.filter((i) => i.score > 7).map((i) => i.id),
  advisoryIssueIds: issues.filter((i) => i.score <= 7).map((i) => i.id),
};
const work = (id: string, change: Partial<PlanTask> = {}): PlanTask => ({
  id,
  dependsOn: [],
  criterionIds: [],
  issueIds: [],
  paths: ["src/domain/projects.ts"],
  outcome: "Done",
  verification: "npm test",
  ...change,
});
const plan = (tasks?: PlanTask[]): Plan => ({
  planId: "plan-1",
  scopeDigest,
  expectedParent: parent,
  rollback: "Revert the change",
  tasks: tasks ?? [
    work("T2", { dependsOn: ["T1"], criterionIds: ["C2", "C3"] }),
    work("T1", { criterionIds: ["C1"], issueIds: ["D:review/1"] }),
  ],
});

test("US7 an approved scope becomes an ordered plan with optional advisory findings", () => {
  const store = scopeStore();
  store.set({ approved: scope });
  const decoded = decodePlan({ protocol: 1, type: "plan", payload: plan() });
  assert.ok(decoded);
  const recorded = recordPlan(store.plans, "P", "R", decoded);
  assert.deepEqual(recorded, {
    ok: true,
    checked: { ok: true, order: ["T1", "T2"], advisory: ["D:review/2"] },
    replayed: false,
  });
  assert.deepEqual(recordPlan(store.plans, "P", "R", decoded), { ...recorded, replayed: true });
  const reordered = Object.fromEntries(Object.entries(decoded).reverse()) as unknown as Plan;
  assert.deepEqual(recordPlan(store.plans, "P", "R", reordered), { ...recorded, replayed: true });
  const changed = { ...decoded, rollback: "Other" };
  assert.deepEqual(recordPlan(store.plans, "P", "R", changed), {
    ok: false,
    reason: "key-conflict",
  });
  assert.deepEqual(store.state().intents, ["implement/plan-1"]);
  for (const path of ["../outside.ts", "/etc/passwd", "src/../../x.ts"]) {
    const escaped = plan([work("T1", { criterionIds: ["C1", "C2", "C3"], paths: [path] })]);
    assert.equal(decodePlan({ protocol: 1, type: "plan", payload: escaped }), undefined);
  }
});

test("US8 an invalid plan keeps the prior plan and blocks implementation", () => {
  for (let run = 0; run < 2; run++) {
    const store = scopeStore();
    store.set({ approved: scope });
    assert.ok(recordPlan(store.plans, "P", "R", plan()).ok);
    const before = store.state();
    const invalid: [PlanTask[], string, string][] = [
      [
        [
          work("T1", {
            dependsOn: ["T1"],
            criterionIds: ["C1", "C2", "C3"],
            issueIds: ["D:review/1"],
          }),
        ],
        "cycle",
        "T1",
      ],
      [[work("T1", { criterionIds: ["C1", "C2", "C3"] })], "missing-correction", "D:review/1"],
      [[work("T1", { criterionIds: ["C1", "C2", "C9"] })], "expands-scope", "C9"],
      [plan().tasks.map((t) => ({ ...t, dependsOn: ["T7"] })), "missing-dependency", "T7"],
    ];
    for (const [tasks, reason, id] of invalid) {
      const reply = recordPlan(store.plans, "P", "R", { ...plan(tasks), planId: "plan-2" });
      assert.deepEqual(reply, { ok: false, reason, id });
    }
    assert.deepEqual(store.state(), before);
  }
});

test("US9 corrections are covered exactly and advisory findings never become required", () => {
  for (let run = 0; run < 2; run++) {
    const store = scopeStore();
    store.set({ approved: scope });
    const all = { criterionIds: ["C1", "C2", "C3"] };
    const required = plan([work("T1", { ...all, issueIds: ["D:review/1", "D:review/2"] })]);
    assert.deepEqual(recordPlan(store.plans, "P", "R", required), {
      ok: false,
      reason: "advisory-required",
      id: "D:review/2",
    });
    const twice = plan([
      work("T1", { ...all, issueIds: ["D:review/1"] }),
      work("T2", { criterionIds: ["C1"], issueIds: ["D:review/1"] }),
    ]);
    const repeated = recordPlan(store.plans, "P", "R", twice);
    assert.deepEqual(repeated, { ok: false, reason: "repeated-correction", id: "D:review/1" });
    const stable = plan([
      work("T3", { criterionIds: ["C3"] }),
      work("T2", { dependsOn: ["T1"], criterionIds: ["C2"] }),
      work("T1", { criterionIds: ["C1"], issueIds: ["D:review/1"] }),
    ]);
    const accepted = recordPlan(store.plans, "P", "R", stable);
    assert.ok(accepted.ok);
    assert.deepEqual(accepted.checked.order, ["T3", "T1", "T2"]);
  }
});
