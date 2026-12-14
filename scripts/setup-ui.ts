import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { styleText } from "node:util";
import * as ui from "@clack/prompts";

export type Check = Readonly<{ label: string; ok: boolean; detail: string; needed: boolean }>;

const flags = new Set(process.argv.slice(2));

export const interactive =
  !flags.has("--yes") && !!process.stdin.isTTY && !!process.stdout.isTTY && !ui.isCI();

export const say = (text: string) => ui.log.message(text);
export const warn = (text: string) => ui.log.warn(text);
export const fail = (text: string) => ui.log.error(text);

const title = "ORCHESTRA";
const tagline = "Your AI engineering team for T3 Code";

async function reveal() {
  for (let shown = 1; shown <= title.length; shown++) {
    const lit = styleText(["bold", "cyan"], title.slice(0, shown));
    const rest = styleText("dim", title.slice(shown).replace(/./g, "·"));
    process.stdout.write("\r  ◆  " + lit + rest);
    await sleep(45);
  }
  process.stdout.write("\n");
}

export async function banner(version: string) {
  if (interactive) await reveal();
  else console.log("  ◆  " + title);
  console.log("  " + styleText("dim", tagline + "  v" + version) + "\n");
  ui.intro(styleText(["bgCyan", "black"], " Orchestra setup "));
}

export function report(checks: readonly Check[]) {
  for (const check of checks) {
    const line = check.label + styleText("dim", "  " + check.detail);
    if (check.ok) ui.log.success(line);
    else if (check.needed) ui.log.error(line);
    else ui.log.warn(line);
  }
  return checks.every((check) => check.ok || !check.needed);
}

export async function step<T>(label: string, work: () => Promise<T>, done: (value: T) => string) {
  if (!interactive) {
    ui.log.step(label);
    return work();
  }
  const spin = ui.spinner({ indicator: "timer" });
  spin.start(label);
  try {
    const value = await work();
    spin.stop(done(value));
    return value;
  } catch (error) {
    spin.error(label + " failed");
    throw error;
  }
}

export async function choose<T extends string>(
  message: string,
  options: ui.Option<T>[],
  fallback: T,
) {
  if (!interactive) return fallback;
  const picked = await ui.select<T>({ message, options, initialValue: fallback });
  return ui.isCancel(picked) ? undefined : picked;
}

export async function agree(message: string) {
  if (!interactive) return true;
  const answer = await ui.confirm({ message, initialValue: false });
  return answer === true;
}

function stream(args: readonly string[], log: string, show: (line: string) => void) {
  mkdirSync(dirname(log), { recursive: true });
  const file = createWriteStream(log);
  const child = spawn("node", args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let rest = "";
  const take = (chunk: Buffer) => {
    file.write(chunk);
    const lines = (rest + chunk.toString("utf8")).split(/\r?\n/);
    rest = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) show(line);
  };
  child.stdout.on("data", take);
  child.stderr.on("data", take);
  return new Promise<number>((done) => {
    let settled = false;
    const settle = (code: number) => {
      if (settled) return;
      settled = true;
      file.end(() => done(code));
    };
    file.on("error", () => {
      child.kill();
      settled = true;
      done(1);
    });
    child.on("error", () => settle(-1));
    child.on("close", (code) => settle(code ?? 1));
  });
}

export async function build(args: readonly string[], log: string) {
  if (!interactive) return stream(args, log, (line) => console.log(line));
  const view = ui.taskLog({ title: "Building the Orchestra interface", limit: 6 });
  const code = await stream(args, log, (line) => view.message(line));
  if (code === 0) view.success("Orchestra interface built");
  else view.error("The interface build stopped. Full log: " + log, { showLog: true });
  return code;
}

export function note(lines: readonly string[], heading: string) {
  ui.note(lines.join("\n"), heading);
}

export function finish(text: string, ok: boolean) {
  if (ok) ui.outro(styleText("green", text));
  else ui.cancel(text);
}
