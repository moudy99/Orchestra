import { architectureFits, type HostPair, type PackageManifest } from "./manifest.ts";
import type { HostSnapshot } from "./verify.ts";

export type Worker = Readonly<{
  workerId: string;
  owned: boolean;
  state: "idle" | "running" | "uncertain";
}>;
export type LifecycleDeps = Readonly<{
  lock: (holder: string) => Promise<string | undefined>;
  unlock: (lease: string) => Promise<void>;
  workers: () => Promise<readonly Worker[]>;
  stop: (workerId: string) => Promise<void>;
}>;
export type Quiesced =
  | Readonly<{ ok: true; stopped: readonly string[] }>
  | Readonly<{ ok: false; reason: "uncertain-writer"; item: string }>;

export function hostPair(host: HostSnapshot): HostPair {
  return { desktop: host.desktop, server: host.server };
}

export function samePair(a: HostPair, b: HostPair) {
  return a.desktop === b.desktop && a.server === b.server;
}

export function hostTag(value: string) {
  return (
    value.length <= 80 && /^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9]+(?:[.+-][a-zA-Z0-9]+)*)?$/.test(value)
  );
}

export function supportsHost(
  manifest: PackageManifest,
  host: Pick<HostSnapshot, "desktop" | "server" | "threadReader">,
) {
  if (manifest.hostPolicy === "thread-reader")
    return host.threadReader === true && hostTag(host.desktop) && host.desktop === host.server;
  return manifest.hostPairs.some((pair) => samePair(pair, host));
}

export function supports(manifest: PackageManifest, host: HostSnapshot) {
  return architectureFits(manifest, host.architecture) && supportsHost(manifest, host);
}

export async function unsettledWriter(deps: LifecycleDeps) {
  const workers = await deps.workers();
  return workers.find((w) => w.owned && w.state === "uncertain")?.workerId;
}

export async function quiesce(deps: LifecycleDeps): Promise<Quiesced> {
  const uncertain = await unsettledWriter(deps);
  if (uncertain !== undefined) return { ok: false, reason: "uncertain-writer", item: uncertain };
  const running = (await deps.workers())
    .filter((w) => w.owned && w.state === "running")
    .map((w) => w.workerId)
    .sort();
  for (const workerId of running) await deps.stop(workerId);
  const unsettled = (await deps.workers()).find((w) => w.owned && w.state !== "idle");
  if (unsettled) return { ok: false, reason: "uncertain-writer", item: unsettled.workerId };
  return { ok: true, stopped: running };
}

export async function withLifecycle<T>(
  deps: LifecycleDeps,
  holder: string,
  work: () => Promise<T>,
  locked: T,
): Promise<T> {
  const lease = await deps.lock(holder);
  if (lease === undefined) return locked;
  try {
    return await work();
  } finally {
    await deps.unlock(lease);
  }
}
