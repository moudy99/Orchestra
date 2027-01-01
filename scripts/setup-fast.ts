import { createHash } from "node:crypto";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, posix } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { interfaceMarker, serves, unlinked, type Places } from "./setup-host.ts";

export const entryMark = "__ORCHESTRA_ENTRY__";
export const clientFolder = "apps/server/dist/client";

export type OverlayFile = Readonly<{
  path: string;
  sha256: string;
  size: number;
  from: "t3" | "blob";
  entry?: boolean;
}>;

export type Overlay = Readonly<{
  t3: string;
  fingerprint: string;
  blob: Readonly<{ url: string; sha256: string; size: number }>;
  marker: Readonly<Record<string, unknown>>;
  files: readonly OverlayFile[];
}>;

export type Assembly = Readonly<{
  overlay: Overlay;
  archive: string;
  staging: string;
  out: string;
  entry: string;
  download: (url: string) => Promise<Uint8Array>;
}>;

type AsarNode = {
  size?: number;
  offset?: string;
  unpacked?: boolean;
  files?: Record<string, AsarNode>;
};
type ReadClient = (path: string) => Buffer | undefined;

const unsafeName = /[\\:*?"<>|\p{Cc}]/u;

export function sha256(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

function darwinArchive() {
  const folders = ["/Applications", posix.join(homedir(), "Applications")];
  for (const folder of folders) {
    let names: string[];
    try {
      names = readdirSync(folder);
    } catch {
      continue;
    }
    const matches = names
      .filter((name) => /^T3 Code.*\.app$/.test(name))
      .sort((a, b) => Number(b === "T3 Code.app") - Number(a === "T3 Code.app"));
    for (const name of matches) {
      const path = posix.join(folder, name, "Contents", "Resources", "app.asar");
      if (existsSync(path)) return path;
    }
  }
  return posix.join("/Applications", "T3 Code.app", "Contents", "Resources", "app.asar");
}

export function t3Archive(
  orchestraRoot: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const override = process.env.ORCHESTRA_T3_ARCHIVE;
  if (override) return override;
  if (platform === "darwin") return darwinArchive();
  return join(dirname(orchestraRoot), "Programs", "t3code", "resources", "server.asar");
}

export function withClient<T>(archive: string, use: (read: ReadClient) => T) {
  const fd = openSync(archive, "r");
  const bytes = (length: number, position: number) => {
    const buffer = Buffer.alloc(length);
    if (readSync(fd, buffer, 0, length, position) !== length)
      throw new Error("T3 Code's archive ended early");
    return buffer;
  };
  try {
    const head = bytes(16, 0);
    const header = JSON.parse(bytes(head.readUInt32LE(12), 16).toString("utf8")) as AsarNode;
    const base = 8 + head.readUInt32LE(4);
    return use((path) => {
      let node: AsarNode | undefined = header;
      for (const part of (clientFolder + "/" + path).split("/")) node = node?.files?.[part];
      if (!node || node.files || node.unpacked || node.size === undefined) return undefined;
      return bytes(node.size, base + Number(node.offset));
    });
  } finally {
    closeSync(fd);
  }
}

function target(folder: string, path: string) {
  const parts = path.split("/");
  const bad = parts.some((part) => !part || part === "." || part === ".." || unsafeName.test(part));
  if (bad) throw new Error("the button lists an unsafe path: " + path);
  return join(folder, ...parts);
}

function place(folder: string, file: OverlayFile, bytes: Buffer, entry: string) {
  if (bytes.length !== file.size || sha256(bytes) !== file.sha256)
    throw new Error(file.path + " does not match the release");
  const path = target(folder, file.path);
  mkdirSync(dirname(path), { recursive: true });
  const text = JSON.stringify(entry).slice(1, -1).replaceAll("`", "\\`").replaceAll("$", "\\$");
  writeFileSync(
    path,
    file.entry ? bytes.toString("utf8").replaceAll(entryMark, () => text) : bytes,
  );
}

function fromT3(job: Assembly) {
  const local = job.overlay.files.filter((file) => file.from === "t3");
  withClient(job.archive, (read) => {
    for (const file of local) {
      const bytes = read(file.path);
      if (!bytes) throw new Error("T3 Code's interface lacks " + file.path);
      place(job.staging, file, bytes, job.entry);
    }
  });
}

async function fromRelease(job: Assembly) {
  const { blob, files } = job.overlay;
  const packed = await job.download(blob.url);
  if (packed.length !== blob.size || sha256(packed) !== blob.sha256)
    throw new Error("the download does not match the release");
  const shipped = files.filter((file) => file.from === "blob");
  const total = shipped.reduce((sum, file) => sum + file.size, 0);
  const data = brotliDecompressSync(packed, { maxOutputLength: total });
  if (data.length !== total) throw new Error("the download does not match the release");
  let offset = 0;
  for (const file of shipped) {
    place(job.staging, file, data.subarray(offset, offset + file.size), job.entry);
    offset += file.size;
  }
}

function swap(staging: string, out: string) {
  const old = out + ".old";
  rmSync(old, { recursive: true, force: true });
  mkdirSync(dirname(out), { recursive: true });
  if (existsSync(out)) renameSync(out, old);
  try {
    renameSync(staging, out);
  } catch (error) {
    if (existsSync(old)) renameSync(old, out);
    throw error;
  }
  rmSync(old, { recursive: true, force: true });
}

export function overlayFor(places: Places, version: string): Overlay | undefined {
  const folder = join(places.root, "versions", version, "interface", "overlays");
  try {
    const path = unlinked(places, join(folder, places.hostVersion + ".json"));
    const overlay = JSON.parse(readFileSync(path, "utf8")) as Overlay;
    const local = overlay.t3 === places.hostVersion && existsSync(t3Archive(places.root));
    return local && serves(places, { fingerprint: overlay.fingerprint }, version)
      ? overlay
      : undefined;
  } catch {
    return undefined;
  }
}

export async function assemble(job: Assembly) {
  for (const file of job.overlay.files) target(job.staging, file.path);
  if (existsSync(job.out) && !existsSync(join(job.out, interfaceMarker)))
    throw new Error("the output folder exists and was not made by Orchestra");
  rmSync(job.staging, { recursive: true, force: true });
  mkdirSync(job.staging, { recursive: true });
  try {
    fromT3(job);
    await fromRelease(job);
    const marker = { ...job.overlay.marker, entry: job.entry, overlay: job.overlay.blob.url };
    writeFileSync(join(job.staging, interfaceMarker), JSON.stringify(marker, null, 2));
    swap(job.staging, job.out);
  } finally {
    rmSync(job.staging, { recursive: true, force: true });
  }
}

export async function download(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error("the download returned HTTP " + response.status);
  return new Uint8Array(await response.arrayBuffer());
}
