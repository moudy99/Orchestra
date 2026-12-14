import assert from "node:assert/strict";
import test from "node:test";
import {
  checkDisclosure,
  previewRun,
  readSettings,
  updateSettings,
  type SettingsDeps,
} from "../src/application/update-settings.ts";
import type { Catalog, ProjectSettings, SettingsChoice } from "../src/domain/settings.ts";

const P = { projectId: "P", actorId: "owner" };
const Q = { projectId: "Q", actorId: "owner" };
const a = { instanceId: "local-a", model: "large" };
const b = { instanceId: "local-b", model: "medium" };
const marker = "sk-test-secret-0029";

function fixture() {
  const saved = new Map<string, ProjectSettings>();
  let catalog: Catalog = {
    teams: ["full-team", "lean"],
    providers: [
      { ...a, grantRef: "grant:a" },
      { ...b, grantRef: "grant:b" },
    ],
  };
  const deps: SettingsDeps = {
    store: {
      read: async (projectId) => structuredClone(saved.get(projectId)),
      replace: async (projectId, expected, next) => {
        await Promise.resolve();
        if ((saved.get(projectId)?.revision ?? 0) !== expected) return false;
        saved.set(projectId, structuredClone(next));
        return true;
      },
    },
    catalog: async () => catalog,
  };
  return {
    deps,
    snapshot: () => JSON.stringify([...saved]),
    drop: (instanceId: string) =>
      void (catalog = {
        ...catalog,
        providers: catalog.providers.filter((p) => p.instanceId !== instanceId),
      }),
  };
}

const both: SettingsChoice = {
  defaultTeamId: "full-team",
  roleBindings: { staff: [a, b] },
  grantRefs: ["grant:a", "grant:b"],
  ceilings: { implementer: "edit-and-commit" },
  budgets: { maxSteps: 100 },
};

async function ok(result: ReturnType<typeof updateSettings>) {
  const settled = await result;
  assert.ok(settled.ok, JSON.stringify(settled));
  return settled.settings;
}

test("US7: changing P's default and provider order changes only new P runs", async () => {
  const { deps } = fixture();
  await ok(updateSettings(deps, P, 0, both));
  await ok(updateSettings(deps, Q, 0, both));
  const historical = await previewRun(deps, P);
  const changed = await ok(
    updateSettings(deps, P, 1, { ...both, defaultTeamId: "lean", roleBindings: { staff: [b, a] } }),
  );
  assert.equal(changed.revision, 2);
  const next = await previewRun(deps, P);
  assert.deepEqual(
    [next.defaultTeamId, next.bindings.staff, next.settingsRevision],
    ["lean", b, 2],
  );
  const other = await previewRun(deps, Q);
  assert.deepEqual([other.defaultTeamId, other.bindings.staff], ["full-team", a]);
  assert.deepEqual([historical.defaultTeamId, historical.bindings.staff], ["full-team", a]);
  assert.ok(Object.isFrozen(historical.bindings));
  const stale = await updateSettings(deps, P, 1, both);
  assert.deepEqual(stale, { ok: false, reason: "stale-revision", current: 2 });
});

for (const round of [1, 2]) {
  test(
    "US8 round " + round + ": revoked or missing providers stop the next disclosure",
    async () => {
      const f = fixture();
      await ok(updateSettings(f.deps, P, 0, both));
      const pinned = await previewRun(f.deps, P);
      let outbound = 0;
      const next = async () => {
        const checked = await checkDisclosure(f.deps, P, pinned, "staff");
        if (checked.ok) outbound++;
        return checked;
      };
      assert.deepEqual(await next(), { ok: true });
      await ok(
        updateSettings(f.deps, P, 1, {
          ...both,
          roleBindings: { staff: [b] },
          grantRefs: ["grant:b"],
        }),
      );
      const before = f.snapshot();
      assert.deepEqual(await next(), { ok: false, reason: "revoked", role: "staff", binding: a });
      f.drop("local-a");
      assert.deepEqual(await next(), {
        ok: false,
        reason: "provider-missing",
        role: "staff",
        binding: a,
      });
      assert.deepEqual(await checkDisclosure(f.deps, P, pinned, "reviewer"), {
        ok: false,
        reason: "provider-missing",
        role: "reviewer",
        binding: null,
      });
      assert.equal(outbound, 1);
      assert.equal(f.snapshot(), before);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US9 " + round + ": a provider approved in P stays unavailable in Q", async () => {
    const f = fixture();
    await ok(updateSettings(f.deps, P, 0, both));
    const onlyB = { ...both, roleBindings: { staff: [b] }, grantRefs: ["grant:b"] };
    await ok(updateSettings(f.deps, Q, 0, onlyB));
    const borrowed = await updateSettings(f.deps, Q, 1, {
      ...onlyB,
      roleBindings: { staff: [a, b] },
    });
    assert.deepEqual(borrowed, {
      ok: false,
      reason: "invalid",
      issues: [{ code: "not-granted", path: "/roleBindings/staff/0" }],
    });
    const qBefore = await readSettings(f.deps, Q);
    await ok(updateSettings(f.deps, P, 1, { ...both, roleBindings: { staff: [b, a] } }));
    assert.deepEqual(await readSettings(f.deps, Q), qBefore);

    const pinned = await previewRun(f.deps, P);
    let outbound = 0;
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const pending = (async () => {
      await gate;
      if ((await checkDisclosure(f.deps, P, pinned, "staff")).ok) outbound++;
    })();
    await ok(
      updateSettings(f.deps, P, 2, {
        ...both,
        roleBindings: { staff: [a] },
        grantRefs: ["grant:a"],
      }),
    );
    release();
    await pending;
    assert.equal(outbound, 0);
    assert.equal((await checkDisclosure(f.deps, Q, pinned, "staff")).ok, false);
  });
}

test("SC-010: settings reopen unchanged, stay per project and never echo a raw key", async () => {
  const f = fixture();
  const saved = await ok(updateSettings(f.deps, P, 0, both));
  await ok(updateSettings(f.deps, Q, 0, { ...both, defaultTeamId: "lean" }));
  assert.deepEqual(await readSettings(f.deps, P), saved);
  const leaked = await updateSettings(f.deps, P, 1, { ...both, grantRefs: [marker, "grant:b"] });
  assert.deepEqual(leaked.ok ? [] : "issues" in leaked && leaked.issues, [
    { code: "invalid-grant-ref", path: "/grantRefs/0" },
    { code: "not-granted", path: "/roleBindings/staff/0" },
  ]);
  assert.ok(!JSON.stringify(leaked).includes(marker));
  assert.deepEqual(
    await updateSettings(f.deps, P, 1, { ...both, budgets: { maxSteps: 0 } }),
    await updateSettings(f.deps, P, 1, { ...both, budgets: { maxSteps: 0 } }),
  );
  assert.deepEqual(await readSettings(f.deps, P), saved);
});

test("review: a revocation saved while the catalog is read stops the disclosure", async () => {
  const f = fixture();
  await ok(updateSettings(f.deps, P, 0, both));
  const pinned = await previewRun(f.deps, P);
  let raced = false;
  const deps: SettingsDeps = {
    ...f.deps,
    catalog: async (projectId) => {
      if (!raced) {
        raced = true;
        await ok(
          updateSettings(f.deps, P, 1, {
            ...both,
            roleBindings: { staff: [b] },
            grantRefs: ["grant:b"],
          }),
        );
      }
      return f.deps.catalog(projectId);
    },
  };
  assert.deepEqual(await checkDisclosure(deps, P, pinned, "staff"), {
    ok: false,
    reason: "revoked",
    role: "staff",
    binding: a,
  });
});

test("review: settings keep only known fields and another project never sees P's binding", async () => {
  const f = fixture();
  const smuggled = {
    ...both,
    apiKey: marker,
    roleBindings: { staff: [{ ...a, apiKey: marker }, b] },
  } as SettingsChoice;
  const saved = await ok(updateSettings(f.deps, P, 0, smuggled));
  for (const text of [
    f.snapshot(),
    JSON.stringify(saved),
    JSON.stringify(await previewRun(f.deps, P)),
  ])
    assert.ok(!text.includes(marker));
  const pinned = await previewRun(f.deps, P);
  assert.deepEqual(await checkDisclosure(f.deps, Q, pinned, "staff"), {
    ok: false,
    reason: "wrong-project",
    role: "staff",
    binding: null,
  });
});
