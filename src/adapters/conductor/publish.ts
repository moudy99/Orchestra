import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { unlinkedPath } from "../library/io.ts";
import { nodeFileIo } from "../library/node-io.ts";
import { interfaceMarker } from "../library/publish.ts";
import { ticketName } from "../t3/requests.ts";
import { stoppedWithThread, type Journal } from "./journal.ts";
import { indexOf, isRunView, type RunIndex, type RunView } from "./view.ts";

const shownRuns = 50;
const viewSuffix = ".view.json";
const stepsSuffix = ".steps.json";

export type StepDetail = Readonly<{ task?: string; result?: unknown }>;

export function taskPath(runs: string, ticket: string, step: string) {
  return join(runs, ticket, step.replace(/[^A-Za-z0-9-]/g, "_") + ".md");
}

export function writeText(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  const draft = path + ".tmp-" + process.pid;
  writeFileSync(draft, text, "utf8");
  renameSync(draft, path);
}

export function readJson(path: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  return JSON.parse(text) as unknown;
}

function readText(path: string) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

function stepDetails(runs: string, ticket: string): Record<string, StepDetail> | undefined {
  try {
    const journal = readJson(join(runs, ticket + ".json")) as Journal | undefined;
    if (journal?.ticket !== ticket) return undefined;
    const values = new Map(journal.entries.map((item) => [item.name, item.value]));
    const agents = Object.entries(journal.issued).filter(([, issued]) => issued.task !== undefined);
    return Object.fromEntries(
      agents.map(([step]) => {
        const entry = values.get(step) as
          Readonly<{ outcome?: string; value?: unknown }> | undefined;
        const task = readText(taskPath(runs, ticket, step));
        return [
          step,
          {
            ...(task === undefined ? {} : { task }),
            ...(entry?.outcome === "done" ? { result: entry.value } : {}),
          },
        ];
      }),
    );
  } catch {
    return undefined;
  }
}

function storedView(runs: string, name: string): RunView[] {
  try {
    const view = readJson(join(runs, name));
    if (!isRunView(view) || !ticketName.test(view.ticket)) return [];
    if (name !== view.ticket + viewSuffix) return [];
    if (view.state !== "stopped" || view.reason !== stoppedWithThread) return [view];
    // The old idle detector used a distinctive terminal reason. Explicit stops stay final.
    return [
      {
        ...view,
        state: "paused",
        reason: undefined,
        steps: view.steps.map((step) =>
          step.state === "stopped" ? { ...step, state: "paused" } : step,
        ),
      },
    ];
  } catch {
    return [];
  }
}

function storedViews(runs: string) {
  if (!existsSync(runs)) return [];
  return readdirSync(runs)
    .filter((name) => name.endsWith(viewSuffix))
    .flatMap((name) => storedView(runs, name));
}

function interfaceFolders(home: string) {
  const root = join(home, "interface");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .map((name) => join(root, name))
    .filter((folder) => existsSync(join(folder, interfaceMarker)));
}

type Shown = Readonly<{ view: RunView; steps?: Record<string, StepDetail> }>;

function publishTo(folder: string, shown: readonly Shown[], index: RunIndex, changed?: string) {
  const target = unlinkedPath(folder, join(folder, "orchestra", "runs"), nodeFileIo);
  mkdirSync(target, { recursive: true });
  for (const { view, steps } of shown) {
    const file = join(target, view.ticket + ".json");
    const keep = changed !== undefined && view.ticket !== changed && existsSync(file);
    if (keep) continue;
    writeText(file, JSON.stringify(view));
    if (steps) writeText(join(target, view.ticket + stepsSuffix), JSON.stringify(steps));
  }
  writeText(join(folder, "orchestra", "runs.json"), JSON.stringify(index));
  const listed = new Set(
    shown.flatMap(({ view }) => [view.ticket + ".json", view.ticket + stepsSuffix]),
  );
  for (const name of readdirSync(target))
    if (name.endsWith(".json") && !listed.has(name)) rmSync(join(target, name), { force: true });
}

export function publishRuns(home: string, changed?: RunView) {
  const runs = join(home, "data", "runs");
  if (changed) writeText(join(runs, changed.ticket + viewSuffix), JSON.stringify(changed));
  const views = storedViews(runs);
  const index = indexOf(views, shownRuns);
  const tickets = new Set(index.runs.map((run) => run.ticket));
  const shown = views
    .filter((view) => tickets.has(view.ticket))
    .map((view) => {
      const fresh = changed === undefined || view.ticket === changed.ticket;
      const steps = fresh ? stepDetails(runs, view.ticket) : undefined;
      return steps ? { view, steps } : { view };
    });
  for (const folder of interfaceFolders(home)) publishTo(folder, shown, index, changed?.ticket);
}
