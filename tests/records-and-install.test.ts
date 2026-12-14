import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { sha256 } from "../src/adapters/artifacts/store.ts";
import {
  confirmExport,
  previewExport,
  type Bundle,
  type ExportPreview,
} from "../src/application/export-run.ts";
import { confirmRemoval, previewRemoval } from "../src/application/remove-history.ts";
import { install } from "../installer/windows/install.ts";
import {
  exportFixture,
  hostFixture,
  manifest,
  payload,
  removalFixture,
  token,
} from "./support/records-fixtures.ts";

const ctx = { projectId: "P", actorId: "owner" };
const request = { runId: "R", selectedIds: ["plan", "spec-doc"], targetRef: "exports/run-R" };

async function preview(f: ReturnType<typeof exportFixture>, targetRef = request.targetRef) {
  const result = await previewExport(f.deps, ctx, { ...request, targetRef });
  assert.ok(result.ok, JSON.stringify(result));
  return result.preview;
}

async function intentFor(f: ReturnType<typeof removalFixture>) {
  const result = await previewRemoval(f.deps, ctx, ["old"]);
  assert.ok(result.ok);
  return result.intent;
}

test("US1: the confirmed export matches its manifest and keeps only redacted relative files", async () => {
  const f = exportFixture();
  const approved = await preview(f);
  assert.deepEqual(approved.omissions, [
    { id: "summary/initiator", reason: "private-field" },
    { id: "summary/prompt", reason: "private-field" },
    { id: "review", reason: "not-selected" },
  ]);
  assert.equal(approved.redactions, 3);
  const done = await confirmExport(f.deps, ctx, approved);
  assert.deepEqual(done, { ok: true, manifestDigest: approved.manifestDigest, replayed: false });
  const bundle = f.targets.get(request.targetRef) as Bundle;
  assert.deepEqual(
    bundle.files.map((x) => x.path),
    ["summary.json", "items/001-plan.md", "items/003-attachment.md"],
  );
  assert.deepEqual(
    bundle.manifest.entries,
    bundle.files.map((x) => ({
      path: x.path,
      digest: sha256(x.text),
      bytes: Buffer.byteLength(x.text, "utf8"),
    })),
  );
  const text = JSON.stringify(bundle);
  for (const leak of [token, "alice", "C:\\\\Users", "/home/", "secret instructions", "Private"])
    assert.ok(!text.includes(leak), leak);
  assert.ok(bundle.files.every((x) => !x.path.startsWith("/") && !x.path.includes("..")));
});

for (const round of [1, 2]) {
  test(
    "US2 round " + round + ": a changed report or a cancelled preview writes nothing",
    async () => {
      const f = exportFixture();
      await preview(f);
      assert.equal(f.publishes(), 0);
      const approved = await preview(f);
      f.edit("plan", "# Plan\nTampered", true);
      assert.deepEqual(await confirmExport(f.deps, ctx, approved), {
        ok: false,
        reason: "changed-source",
        itemId: "plan",
      });
      f.edit("plan", "# Plan\nRevised");
      const changed = await confirmExport(f.deps, ctx, approved);
      assert.ok(!changed.ok && changed.reason === "preview-changed" && changed.preview);
      assert.notEqual(changed.preview.manifestDigest, approved.manifestDigest);
      assert.deepEqual([f.publishes(), f.targets.size], [0, 0]);
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US3 " + round + ": a destination created after preview is never overwritten", async () => {
    const f = exportFixture();
    const approved = await preview(f);
    f.sentinel(request.targetRef, "user file");
    assert.deepEqual(await confirmExport(f.deps, ctx, approved), {
      ok: false,
      reason: "destination-exists",
    });
    assert.equal(f.targets.get(request.targetRef), "user file");
    assert.equal(f.targets.size, 1);
    const moved = await preview(f, "exports/run-R-2");
    assert.equal((await confirmExport(f.deps, ctx, moved)).ok, true);
    const again = await confirmExport(f.deps, ctx, moved);
    assert.deepEqual(again, { ok: true, manifestDigest: moved.manifestDigest, replayed: true });
  });
}

test("US4: removing inactive history deletes only its exclusive owned records", async () => {
  const f = removalFixture();
  const intent = await intentFor(f);
  assert.deepEqual(intent.exclusiveIds, ["old/plan", "old/test"]);
  assert.deepEqual(intent.retainedIds, [
    { id: "old/shared", reason: "shared" },
    { id: "old/worktree", reason: "not-owned" },
  ]);
  const removed = await confirmRemoval(f.deps, ctx, intent);
  assert.deepEqual(removed, {
    ok: true,
    removed: ["old/plan", "old/test"],
    retained: intent.retainedIds,
  });
  assert.deepEqual(f.records(), ["old/shared", "old/worktree"]);
  assert.deepEqual(
    f.runs().map((r) => [r.runId, r.removed]),
    [
      ["old", true],
      ["live", false],
      ["other", false],
    ],
  );
});

for (const round of [1, 2]) {
  test(
    "US5 round " + round + ": an activated run or redirected directory stops cleanup first",
    async () => {
      for (const change of ["activate", "redirect"] as const) {
        const f = removalFixture();
        const intent = await intentFor(f);
        if (change === "activate") f.activate("old");
        else f.redirect("old/test");
        const stopped = await confirmRemoval(f.deps, ctx, intent);
        assert.ok(!stopped.ok && stopped.reason === "inventory-changed");
        assert.notEqual(stopped.intent.confirmationDigest, intent.confirmationDigest);
        assert.deepEqual(f.unlinked, []);
        assert.ok(f.runs().every((r) => !r.removed));
      }
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test("US6 " + round + ": a resumed cleanup keeps a record that became shared", async () => {
    const f = removalFixture();
    const intent = await intentFor(f);
    f.crashAfter(1);
    await assert.rejects(confirmRemoval(f.deps, ctx, intent), /interrupted/);
    assert.deepEqual(f.unlinked, ["old/plan"]);
    f.share("old/test", "other");
    const resumed = await confirmRemoval(f.deps, ctx, intent);
    assert.deepEqual(resumed, {
      ok: true,
      removed: ["old/plan"],
      retained: [...intent.retainedIds, { id: "old/test", reason: "shared" }],
    });
    assert.deepEqual(f.records(), ["old/shared", "old/test", "old/worktree"]);
  });
}

test("US7: installing twice leaves one action and the original chat, sessions and updater", async () => {
  const host = hostFixture();
  const before = host.state();
  const first = await install(host.deps, manifest(), payload);
  assert.ok(first.ok && !first.reused);
  const second = await install(host.deps, manifest(), payload);
  assert.ok(second.ok && second.reused);
  const after = host.state();
  assert.equal(host.actions(), 1);
  assert.equal(after.registrations.length, 1);
  assert.ok(host.restartChat());
  assert.deepEqual(
    [after.sessions, after.updateChannel, after.preferences],
    [before.sessions, before.updateChannel, before.preferences],
  );
  assert.deepEqual(
    Object.keys(after.files).sort(),
    [...Object.keys(before.files), ...Object.keys(payload.files)].sort(),
  );
});

for (const round of [1, 2]) {
  test(
    "US8 round " + round + ": a bad signature or unsupported host pair changes nothing",
    async () => {
      const cases = [
        {
          input: manifest(),
          files: { ...payload, signature: "invalid" as const },
          reason: "invalid-signature",
        },
        {
          input: manifest({ hostPairs: [{ desktop: "0.9.3", server: "0.9.4" }] }),
          files: payload,
          reason: "unsupported-host-pair",
        },
        {
          input: { ...manifest(), ownedPaths: ["T3/app.asar"] },
          files: payload,
          reason: "invalid-manifest",
        },
      ];
      for (const { input, files, reason } of cases) {
        const host = hostFixture();
        const before = host.snapshot();
        const refused = await install(host.deps, input, files);
        assert.ok(!refused.ok);
        assert.deepEqual(refused.report.reasons, [reason]);
        assert.deepEqual([refused.report.desktop, refused.report.server], ["0.9.4", "0.9.4"]);
        assert.equal(host.snapshot(), before);
        assert.deepEqual(host.steps, []);
      }
    },
  );
}

for (const round of ["fresh", "repeat"]) {
  test(
    "US9 " + round + ": an install interrupted before activation reconciles on rerun",
    async () => {
      const host = hostFixture();
      const before = host.state();
      host.interruptActivation();
      await assert.rejects(install(host.deps, manifest(), payload), /interrupted/);
      const interrupted = host.state();
      assert.deepEqual(
        interrupted.registrations.map((r) => r.active),
        [false],
      );
      const resumed = await install(host.deps, manifest(), payload);
      assert.ok(resumed.ok && resumed.reused);
      const after = host.state();
      assert.deepEqual(after.registrations, [
        { registrationId: "orchestra.composer-action", version: "1.0.0", active: true },
      ]);
      assert.deepEqual(after.files, interrupted.files);
      assert.deepEqual(after.preferences, before.preferences);
    },
  );
}

test("SC-010: reopened exports, removals and installs agree and expose nothing private", async () => {
  const f = exportFixture();
  const first: ExportPreview = await preview(f);
  assert.deepEqual(await preview(f), first);
  assert.ok(!JSON.stringify(first).includes(token));
  assert.deepEqual(await previewExport(f.deps, { projectId: "Q", actorId: "owner" }, request), {
    ok: false,
    reason: "unavailable",
  });
  const r = removalFixture();
  const intent = await intentFor(r);
  assert.deepEqual(await intentFor(r), intent);
  assert.deepEqual(await confirmRemoval(r.deps, { projectId: "Q", actorId: "owner" }, intent), {
    ok: false,
    reason: "unavailable",
  });
  assert.deepEqual(
    await confirmRemoval(r.deps, ctx, {
      ...intent,
      exclusiveIds: [...intent.exclusiveIds, "old/shared"],
    }),
    { ok: false, reason: "invalid-intent" },
  );
  const host = hostFixture();
  const refused = await install(host.deps, manifest(), { ...payload, signature: "missing" });
  const again = await install(host.deps, manifest(), { ...payload, signature: "missing" });
  assert.deepEqual(refused, again);
});
