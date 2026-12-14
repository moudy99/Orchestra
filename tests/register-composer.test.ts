import assert from "node:assert/strict";
import test from "node:test";
import {
  composerSurfaces,
  routeKey,
  type ComposerHost,
  type HostBuild,
  type RegistrationVerdict,
} from "../src/adapters/t3/surface.ts";
import {
  modeOf,
  reduceComposer,
  type ComposerAction,
  type ComposerModes,
} from "../src/presentation/composer/mode.ts";

const build: HostBuild = { desktop: "0.1.15", server: "0.1.15" };
const supported: RegistrationVerdict = { ...build, result: "supported" };
const enter = { key: "Enter", shiftKey: false, isComposing: false, repeat: false };
const P = { projectId: "P", threadId: "T1" };
const Q = { projectId: "Q", threadId: "T9" };
const fullTeam = { workflowId: "full-team", revision: 1 };

function fakeHost(current: HostBuild = build, contribute = true, exclusiveSend = true) {
  const counts = { registered: 0, disposed: 0, listeners: 0, chat: 0 };
  const draft = Object.freeze({
    text: "Fix the login bug",
    attachments: Object.freeze(["screenshot.png"]),
    model: "local-a/large",
    focus: "composer",
  });
  const host: ComposerHost = {
    build: () => current,
    contribute: () => {
      if (!contribute) return undefined;
      counts.registered++;
      counts.listeners++;
      return {
        exclusiveSend,
        dispose: () => {
          counts.disposed++;
          counts.listeners--;
        },
      };
    },
  };
  const press = (state: ComposerModes, scope: typeof P) => {
    const route = routeKey(enter, { ready: modeOf(state, scope).mode === "ready", pending: false });
    if (route === "host") counts.chat++;
    return route;
  };
  return { host, counts, draft, press };
}

function compose(actions: readonly ComposerAction[], state: ComposerModes = { entries: {} }) {
  return actions.reduce(reduceComposer, state);
}

test("US4: one action toggles Orchestra and leaves the host draft and model untouched", () => {
  const { host, counts, draft, press } = fakeHost();
  const surfaces = composerSurfaces(host, supported);
  const first = surfaces.connect("composer", P);
  assert.deepEqual(surfaces.connect("composer", P), first);
  assert.deepEqual([first.registered, counts.registered, counts.listeners], [true, 1, 1]);
  const before = structuredClone(draft);

  const chosen = compose([
    { type: "open", scope: P },
    { type: "choose", scope: P, selection: fullTeam },
  ]);
  assert.deepEqual(modeOf(chosen, P), { mode: "ready", selection: fullTeam });
  assert.equal(press(chosen, P), "claim");
  const created = compose(
    [
      { type: "open", scope: P },
      { type: "choose", scope: P, selection: { workflowId: "wf-new", revision: 1 } },
      { type: "off", scope: P },
    ],
    chosen,
  );
  assert.deepEqual([modeOf(created, P).mode, created.picker], ["off", undefined]);
  assert.equal(press(created, P), "host");
  assert.deepEqual(draft, before);
  assert.deepEqual([counts.chat, counts.listeners], [1, 1]);
  const dismissed = compose(
    [
      { type: "open", scope: P },
      { type: "dismiss", scope: P },
    ],
    chosen,
  );
  assert.deepEqual(modeOf(dismissed, P), modeOf(chosen, P));

  surfaces.disconnect("composer");
  surfaces.disconnect("composer");
  assert.deepEqual([counts.disposed, counts.listeners], [1, 0]);
});

for (const round of [1, 2]) {
  test("US5 round " + round + ": an unverified or unsupported host keeps ordinary chat", () => {
    const cases = [
      [fakeHost({ ...build, desktop: "0.1.16" }), supported, "unverified-host"],
      [fakeHost(), { ...supported, result: "unknown" }, "unverified-host"],
      [fakeHost(), undefined, "unverified-host"],
      [fakeHost(build, false), supported, "unsupported"],
      [fakeHost(build, true, false), supported, "no-exclusive-send"],
    ] as const;
    for (const [fake, verdict, reason] of cases) {
      const surfaces = composerSurfaces(fake.host, verdict);
      for (const scope of [P, { projectId: "P", threadId: "T-new" }]) {
        assert.deepEqual(surfaces.connect("composer", scope), {
          registered: false,
          surfaceId: "composer",
          reason,
        });
        assert.equal(fake.press({ entries: {} }, scope), "host");
      }
      assert.deepEqual([fake.counts.listeners, fake.counts.chat], [0, 2]);
      assert.equal(fake.counts.registered, fake.counts.disposed);
    }
  });
}

for (const round of ["fresh", "repeat"]) {
  test("US6 " + round + ": switching projects keeps one registration and no stale choice", () => {
    const { host, counts, draft, press } = fakeHost();
    const surfaces = composerSurfaces(host, supported);
    surfaces.connect("composer", P);
    const open = compose([{ type: "open", scope: P }]);
    const moved = surfaces.connect("composer", Q);
    assert.deepEqual([moved.registered && moved.projectId, counts.registered], ["Q", 1]);
    const stale = reduceComposer(open, { type: "choose", scope: Q, selection: fullTeam });
    assert.equal(stale.error, "stale-scope");
    assert.deepEqual([modeOf(stale, Q).mode, press(stale, Q)], ["off", "host"]);
    surfaces.connect("composer", P);
    const back = reduceComposer(open, { type: "choose", scope: P, selection: fullTeam });
    assert.deepEqual([modeOf(back, P).mode, modeOf(back, Q).mode], ["ready", "off"]);
    const elsewhere = compose([{ type: "open", scope: Q }], open);
    assert.deepEqual([modeOf(elsewhere, P).mode, elsewhere.picker], ["off", Q]);
    assert.deepEqual([counts.registered, counts.listeners, draft.model], [1, 1, "local-a/large"]);
  });
}

test("SC-010: reconnecting reopens the same registration and refusal without host changes", () => {
  const { host, counts } = fakeHost();
  const surfaces = composerSurfaces(host, supported);
  const original = surfaces.connect("composer", P);
  assert.deepEqual(surfaces.connect("composer", P), original);
  const refused = fakeHost({ ...build, server: "0.1.16" });
  const blocked = composerSurfaces(refused.host, supported);
  assert.deepEqual(blocked.connect("composer", P), blocked.connect("composer", P));
  assert.deepEqual([counts.registered, refused.counts.registered], [1, 0]);
  assert.ok(!JSON.stringify(original).includes("Fix the login bug"));
});

test("Review: a reconnect after a host update rechecks the build and removes the action", () => {
  let current = build;
  const fake = fakeHost();
  const host: ComposerHost = { ...fake.host, build: () => current };
  const surfaces = composerSurfaces(host, supported);
  assert.equal(surfaces.connect("composer", P).registered, true);
  current = { ...build, server: "0.1.16" };
  assert.deepEqual(surfaces.connect("composer", P), {
    registered: false,
    surfaceId: "composer",
    reason: "unverified-host",
  });
  assert.deepEqual([fake.counts.listeners, fake.counts.disposed], [0, 1]);
});

test("Review: overlapping surface managers share one registration per host surface", () => {
  const { host, counts } = fakeHost();
  const first = composerSurfaces(host, supported);
  const second = composerSurfaces(host, supported);
  assert.deepEqual(second.connect("composer", Q), { ...first.connect("composer", P), ...Q });
  assert.deepEqual([counts.registered, counts.listeners], [1, 1]);
  first.disconnect("composer");
  second.disconnect("composer");
  assert.deepEqual([counts.disposed, counts.listeners], [1, 0]);
});
