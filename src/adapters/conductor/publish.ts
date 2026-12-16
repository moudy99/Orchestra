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
import { indexOf, isRunView, type RunIndex, type RunView } from "./view.ts";

const shownRuns = 50;
const viewSuffix = ".view.json";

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

function storedView(runs: string, name: string): RunView[] {
  try {
    const view = readJson(join(runs, name));
    if (!isRunView(view) || !ticketName.test(view.ticket)) return [];
    return name === view.ticket + viewSuffix ? [view] : [];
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

function publishTo(folder: string, shown: readonly RunView[], index: RunIndex, changed?: string) {
  const target = unlinkedPath(folder, join(folder, "orchestra", "runs"), nodeFileIo);
  mkdirSync(target, { recursive: true });
  for (const view of shown) {
    const file = join(target, view.ticket + ".json");
    const keep = changed !== undefined && view.ticket !== changed && existsSync(file);
    if (!keep) writeText(file, JSON.stringify(view));
  }
  writeText(join(folder, "orchestra", "runs.json"), JSON.stringify(index));
  const listed = new Set(shown.map((view) => view.ticket + ".json"));
  for (const name of readdirSync(target))
    if (name.endsWith(".json") && !listed.has(name)) rmSync(join(target, name), { force: true });
}

export function publishRuns(home: string, changed?: RunView) {
  const runs = join(home, "data", "runs");
  if (changed) writeText(join(runs, changed.ticket + viewSuffix), JSON.stringify(changed));
  const views = storedViews(runs);
  const index = indexOf(views, shownRuns);
  const tickets = new Set(index.runs.map((run) => run.ticket));
  const shown = views.filter((view) => tickets.has(view.ticket));
  for (const folder of interfaceFolders(home)) publishTo(folder, shown, index, changed?.ticket);
}
