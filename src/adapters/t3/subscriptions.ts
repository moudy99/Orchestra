import type { RunState } from "../../application/ports/journal.ts";
import { RunFeed, type FeedSource } from "../../application/subscribe.ts";
import { eventSchema } from "../journal/index.ts";

export type Access = (actorId: string, projectId: string) => boolean;
type Listener = Readonly<{ actorId: string; deliver: (state: RunState) => void }>;
type Shared = { feed: RunFeed; listeners: Set<Listener> };
export type Subscription = Readonly<{ ready: Promise<void>; close: () => void }>;

const key = (projectId: string, runId: string) => JSON.stringify([projectId, runId]);

export class RunSubscriptions {
  readonly #shared = new Map<string, Shared>();
  readonly #source: FeedSource;
  readonly #access: Access;
  readonly #limit: number;

  constructor(source: FeedSource, access: Access, limit = 256) {
    this.#source = source;
    this.#access = access;
    this.#limit = limit;
  }

  subscribe(
    actorId: string,
    projectId: string,
    runId: string,
    deliver: (state: RunState) => void,
  ): Subscription | undefined {
    if (!this.#access(actorId, projectId)) return undefined;
    const prior = this.#shared.get(key(projectId, runId));
    const entry = prior ?? this.#open(projectId, runId);
    const listener = { actorId, deliver };
    entry.listeners.add(listener);
    const state = prior?.feed.current();
    if (state) deliver(state);
    return {
      ready: entry.feed.ready,
      close: () => this.#release(key(projectId, runId), entry, listener),
    };
  }

  deliver(projectId: string, raw: unknown): Promise<void> {
    const parsed = eventSchema.safeParse(raw);
    if (!parsed.success) return Promise.resolve();
    const entry = this.#shared.get(key(projectId, parsed.data.runId));
    return entry?.feed.receive(parsed.data) ?? Promise.resolve();
  }

  refresh(projectId: string, runId: string): Promise<void> {
    return this.#shared.get(key(projectId, runId))?.feed.refresh() ?? Promise.resolve();
  }

  revoke(actorId: string): void {
    for (const [id, entry] of this.#shared)
      for (const l of entry.listeners) if (l.actorId === actorId) this.#release(id, entry, l);
  }

  active(): number {
    return this.#shared.size;
  }

  #release(id: string, entry: Shared, listener?: Listener): void {
    if (listener) entry.listeners.delete(listener);
    if (!entry.listeners.size && this.#shared.get(id) === entry) this.#shared.delete(id);
  }

  #open(projectId: string, runId: string): Shared {
    const id = key(projectId, runId);
    const listeners = new Set<Listener>();
    const publish = (state: RunState) => {
      for (const l of listeners) if (!this.#access(l.actorId, projectId)) listeners.delete(l);
      this.#release(id, entry);
      for (const l of listeners) l.deliver(state);
    };
    const feed = new RunFeed(this.#source, projectId, runId, { limit: this.#limit, publish });
    const entry: Shared = { feed, listeners };
    this.#shared.set(id, entry);
    return entry;
  }
}
