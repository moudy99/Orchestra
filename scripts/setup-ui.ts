import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { styleText } from "node:util";
import * as ui from "@clack/prompts";
import {
  lastStage,
  logoPixels,
  renderLogo,
  renderWordmark,
  wordmarkRows,
  type ColorMode,
} from "./setup-art.ts";

export type Check = Readonly<{ label: string; ok: boolean; detail: string; needed: boolean }>;

const flags = new Set(process.argv.slice(2));

export const interactive =
  !flags.has("--yes") && !!process.stdin.isTTY && !!process.stdout.isTTY && !ui.isCI();

export const say = (text: string) => ui.log.message(text);
export const warn = (text: string) => ui.log.warn(text);
export const fail = (text: string) => ui.log.error(text);

const tagline = "Your AI engineering team for T3 Code";
const logoSize = 40;
const wordWidth = wordmarkRows()[0]?.length ?? 0;
const indent = "  ";

function colorMode(): ColorMode {
  if (!process.stdout.isTTY || process.env.NO_COLOR) return "none";
  if (process.stdout.hasColors(2 ** 24)) return "truecolor";
  return process.stdout.hasColors(256) ? "256" : "none";
}

function centered(lines: readonly string[], width: number) {
  const pad = " ".repeat(Math.max(Math.floor((wordWidth - width) / 2), 0));
  return lines.map((line) => indent + pad + line);
}

function creditLine(version: string) {
  const text = tagline + "  ·  v" + version;
  return centered([styleText("dim", text)], text.length);
}

function redraw(lines: readonly string[], drawn: number) {
  const up = drawn > 0 ? "\x1b[" + drawn + "A" : "";
  process.stdout.write(up + lines.map((line) => "\x1b[2K" + line).join("\n") + "\n");
}

async function perform(mode: ColorMode, version: string) {
  const logo = (stage: number) => centered(renderLogo(logoPixels(logoSize, stage), mode), logoSize);
  const credit = creditLine(version);
  const showCursor = () => process.stdout.write("\x1b[?25h");
  const interrupted = () => {
    showCursor();
    process.exit(130);
  };
  process.stdout.write("\x1b[?25l");
  process.once("exit", showCursor);
  process.once("SIGINT", interrupted);
  console.log();
  let drawn = 0;
  for (let stage = 0; stage <= lastStage; stage++) {
    redraw(logo(stage), drawn);
    drawn = logoSize / 2;
    await sleep(stage === 0 ? 260 : 170);
  }
  console.log();
  drawn = 0;
  for (let shown = 0; shown <= wordWidth + 6; shown += 6) {
    redraw(
      renderWordmark(mode, shown).map((line) => indent + line),
      drawn,
    );
    drawn = 6;
    await sleep(28);
  }
  console.log();
  redraw(credit, 0);
  console.log();
  process.off("SIGINT", interrupted);
  process.off("exit", showCursor);
  showCursor();
}

function still(mode: ColorMode, version: string) {
  const columns = process.stdout.columns ?? 80;
  const wide = columns >= wordWidth + indent.length;
  const logo = renderLogo(logoPixels(logoSize), mode);
  console.log();
  if (wide) for (const line of centered(logo, logoSize)) console.log(line);
  else if (columns >= logoSize + indent.length) for (const line of logo) console.log(indent + line);
  console.log();
  if (wide) for (const line of renderWordmark(mode)) console.log(indent + line);
  else console.log(indent + styleText("bold", "ORCHESTRA"));
  console.log();
  const credit = wide
    ? creditLine(version)
    : [indent + styleText("dim", tagline + "  v" + version)];
  for (const line of credit) console.log(line);
  console.log();
}

export async function banner(version: string) {
  const mode = colorMode();
  const roomy =
    (process.stdout.columns ?? 80) >= wordWidth + indent.length &&
    (process.stdout.rows ?? 0) >= logoSize / 2 + 14;
  if (!process.stdout.isTTY)
    console.log(indent + "♪ ORCHESTRA  " + tagline + "  v" + version + "\n");
  else if (interactive && roomy && mode !== "none") await perform(mode, version);
  else still(mode, version);
  ui.intro(styleText(["bgMagenta", "white", "bold"], " ♪ Orchestra setup "));
}

const notes = ["♩", "♪", "♫", "♬"];
const noteColors = ["red", "yellow", "green", "magenta"] as const;
let beat = 0;

function noteFrame(frame: string) {
  beat = (beat + 1) % noteColors.length;
  return styleText(noteColors[beat] ?? "magenta", frame);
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
  const spin = ui.spinner({ indicator: "timer", frames: notes, delay: 140, styleFrame: noteFrame });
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

const buildSteps = [
  { start: /^> git /, label: "Downloading T3 Code's source" },
  { start: /^> npx .* install /, label: "Installing its packages" },
  { start: /^> npx .* build$/, label: "Building the interface with the Orchestra button" },
];

export function buildStep(line: string) {
  const index = buildSteps.findIndex((step) => step.start.test(line));
  const found = buildSteps[index];
  return found && "Step " + (index + 1) + " of " + buildSteps.length + " · " + found.label;
}

export async function build(args: readonly string[], log: string) {
  const recent: string[] = [];
  const spin = interactive
    ? ui.spinner({ indicator: "timer", frames: notes, delay: 140, styleFrame: noteFrame })
    : undefined;
  spin?.start("Preparing the Orchestra button");
  const code = await stream(args, log, (line) => {
    recent.push(line);
    if (recent.length > 8) recent.shift();
    const text = buildStep(line);
    if (!text) return;
    if (spin) spin.message(text);
    else ui.log.step(text);
  });
  if (code === 0) {
    if (spin) spin.stop("Orchestra button built");
    else ui.log.success("Orchestra button built");
    return code;
  }
  if (spin) spin.error("The button build stopped");
  if (code === -1) return code;
  fail("The button build stopped. Full log: " + log);
  if (recent.length) ui.log.message(recent.join("\n"));
  return code;
}

export function note(lines: readonly string[], heading: string) {
  ui.note(lines.join("\n"), heading);
}

export function finish(text: string, ok: boolean) {
  if (ok) ui.outro(styleText("magenta", "♫ ") + styleText("green", text));
  else ui.cancel(text);
}
