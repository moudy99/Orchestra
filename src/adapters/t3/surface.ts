export type HostBuild = Readonly<{ desktop: string; server: string }>;
export type RegistrationVerdict = Readonly<{
  desktop: string;
  server: string;
  result: "supported" | "unsupported" | "unknown";
}>;
export type HostContribution = Readonly<{ exclusiveSend: boolean; dispose: () => void }>;
export type ComposerHost = Readonly<{
  build: () => HostBuild;
  contribute: (surfaceId: string) => HostContribution | undefined;
}>;
export type SurfaceScope = Readonly<{ projectId: string; threadId: string }>;
export type Contribution = Readonly<{
  registered: true;
  surfaceId: string;
  desktopBuild: string;
  serverBuild: string;
  projectId: string;
  threadId: string;
}>;
export type SurfaceRefusal = Readonly<{
  registered: false;
  surfaceId: string;
  reason: "unverified-host" | "unsupported" | "no-exclusive-send";
}>;
export type KeyInput = Readonly<{
  key: string;
  shiftKey: boolean;
  isComposing: boolean;
  repeat: boolean;
}>;
export type ComposerSend = Readonly<{ ready: boolean; pending: boolean }>;
export type KeyRoute = "host" | "claim" | "hold";

function verified(build: HostBuild, verdict: RegistrationVerdict | undefined) {
  return (
    verdict?.result === "supported" &&
    verdict.desktop === build.desktop &&
    verdict.server === build.server
  );
}

type Active = { contribution: Contribution; dispose: () => void };

const registries = new WeakMap<ComposerHost, Map<string, Active>>();

function registryOf(host: ComposerHost) {
  const existing = registries.get(host);
  if (existing) return existing;
  const created = new Map<string, Active>();
  registries.set(host, created);
  return created;
}

export function composerSurfaces(host: ComposerHost, verdict: RegistrationVerdict | undefined) {
  const active = registryOf(host);

  function disconnect(surfaceId: string) {
    const existing = active.get(surfaceId);
    active.delete(surfaceId);
    existing?.dispose();
  }

  function connect(surfaceId: string, scope: SurfaceScope): Contribution | SurfaceRefusal {
    const build = host.build();
    const refuse = (reason: SurfaceRefusal["reason"]) =>
      ({ registered: false, surfaceId, reason }) as const;
    if (!verified(build, verdict)) {
      disconnect(surfaceId);
      return refuse("unverified-host");
    }
    const existing = active.get(surfaceId);
    if (existing) {
      const contribution = { ...existing.contribution, ...scope };
      active.set(surfaceId, { ...existing, contribution });
      return contribution;
    }
    const handle = host.contribute(surfaceId);
    if (!handle) return refuse("unsupported");
    if (!handle.exclusiveSend) {
      handle.dispose();
      return refuse("no-exclusive-send");
    }
    const contribution: Contribution = {
      registered: true,
      surfaceId,
      desktopBuild: build.desktop,
      serverBuild: build.server,
      ...scope,
    };
    active.set(surfaceId, { contribution, dispose: handle.dispose });
    return contribution;
  }

  return { connect, disconnect };
}

export function routeKey(event: KeyInput, composer: ComposerSend): KeyRoute {
  if (!composer.ready && !composer.pending) return "host";
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return "host";
  if (composer.pending || event.repeat) return "hold";
  return "claim";
}
