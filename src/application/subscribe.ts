import { canonical } from "../domain/canonical.ts";
import type { JournalEvent, RunState } from "./ports/journal.ts";
import { applyNext, hydrate, type RunView } from "./views.ts";

export type FeedSource = Readonly<{
  snapshot: (projectId: string, runId: string) => Promise<RunState | undefined>;
  range: (
    projectId: string,
    runId: string,
    after: number,
    through: number,
  ) => Promise<readonly JournalEvent[] | "expired">;
}>;
export type FeedStatus = "hydrating" | "live" | "held";
export type FeedOptions = Readonly<{ limit: number; publish: (state: RunState) => void }>;

export class RunFeed {
  readonly ready: Promise<void>;
  #view: RunView | undefined;
  #status: FeedStatus = "hydrating";
  #pending = new Map<number, JournalEvent>();
  #required = 0;
  #chain: Promise<unknown> = Promise.resolve();

  readonly source: FeedSource;
  readonly projectId: string;
  readonly runId: string;
  readonly options: FeedOptions;

  constructor(source: FeedSource, projectId: string, runId: string, options: FeedOptions) {
    this.source = source;
    this.projectId = projectId;
    this.runId = runId;
    this.options = options;
    this.ready = this.#serial(() => this.#replace());
  }

  status(): FeedStatus {
    return this.#status;
  }

  current(): RunState | undefined {
    return this.#status === "live" ? this.#view?.state : undefined;
  }

  refresh(): Promise<void> {
    return this.#serial(() => this.#replace());
  }

  receive(event: JournalEvent): Promise<void> {
    if (event.runId !== this.runId) return Promise.resolve();
    if (this.#status !== "live") {
      this.#buffer(event);
      return Promise.resolve();
    }
    return this.#serial(async () => {
      const live = this.#status === "live";
      this.#buffer(event);
      if (!live) return;
      return this.#status === "live" ? this.#drain() : this.#replace();
    });
  }

  #serial(work: () => Promise<void>): Promise<void> {
    const run = this.#chain.then(work);
    this.#chain = run.catch(() => undefined);
    return run;
  }

  #hold(sequence: number): void {
    this.#status = "held";
    this.#required = Math.max(this.#required, sequence);
  }

  #buffer(event: JournalEvent): void {
    const prior = this.#pending.get(event.sequence);
    if (prior && canonical(prior) !== canonical(event)) return this.#hold(event.sequence);
    this.#pending.set(event.sequence, event);
    if (this.#pending.size <= this.options.limit) return;
    this.#hold(Math.max(...this.#pending.keys()));
    this.#pending = new Map();
  }

  async #replace(): Promise<void> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const snapshot = await this.source.snapshot(this.projectId, this.runId);
      if (snapshot?.projectId !== this.projectId || snapshot.runId !== this.runId) break;
      const floor = Math.max(this.#required, this.#view?.state.sequence ?? 0);
      if (snapshot.sequence < floor) continue;
      this.#view = hydrate(snapshot);
      this.#required = 0;
      this.#status = "live";
      for (const sequence of this.#pending.keys())
        if (sequence <= snapshot.sequence) this.#pending.delete(sequence);
      this.options.publish(snapshot);
      return this.#drain();
    }
    this.#status = "held";
  }

  async #fill(after: number, before: number): Promise<boolean> {
    const missing = await this.source.range(this.projectId, this.runId, after, before - 1);
    if (missing === "expired") return false;
    missing.forEach((event) => this.#buffer(event));
    return missing.some((event) => event.sequence === after + 1);
  }

  async #drain(): Promise<void> {
    let changed = false;
    while (this.#view && this.#status === "live" && this.#pending.size) {
      const [sequence, event] = [...this.#pending].sort(([a], [b]) => a - b)[0];
      const result = applyNext(this.#view, event, this.options.limit);
      if (result.kind === "early") {
        if (!(await this.#fill(this.#view.state.sequence, sequence))) this.#hold(sequence);
        continue;
      }
      this.#pending.delete(sequence);
      if (result.kind === "conflict") this.#hold(result.sequence);
      if (result.kind === "applied") {
        this.#view = result.view;
        changed = true;
      }
    }
    if (changed && this.#view && this.#status === "live") this.options.publish(this.#view.state);
    if (this.#status === "held") return this.#replace();
  }
}
