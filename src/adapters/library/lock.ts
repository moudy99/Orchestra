import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";

export type Lease = Readonly<{ release: () => Promise<void> }>;

const held = new Map<string, Server>();
const lockName = "library.lock";

/** The Windows pipe the installer uses, under the library's own name. */
function pipe(root: string) {
  const name = "orchestra-library-" + createHash("sha256").update(root).digest("hex").slice(0, 24);
  return "\\\\.\\pipe\\" + name;
}

export function lockAddress(root: string) {
  return process.platform === "win32" ? pipe(root) : join(root, lockName);
}

function alive(pid: number) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

type Holder = Readonly<{ pid: number; startedAt: string }>;

function holder(path: string): Holder | undefined {
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<Holder>;
    if (typeof parsed.pid !== "number" || typeof parsed.startedAt !== "string") return undefined;
    return { pid: parsed.pid, startedAt: parsed.startedAt };
  } catch {
    return undefined;
  }
}

/**
 * The lock is published by `link`, which is atomic: the name appears only once its content is
 * already on disk, and a second link of the same name fails with EEXIST. Nothing is ever observed
 * between "the name exists" and "the name has an owner".
 */
function publish(path: string) {
  const temporary = path + ".new-" + process.pid + "-" + randomUUID();
  const handle = openSync(temporary, "wx");
  try {
    writeSync(handle, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }
  try {
    linkSync(temporary, path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  } finally {
    unlinkSync(temporary);
  }
}

function ours(path: string) {
  return holder(path)?.pid === process.pid;
}

function fileLease(path: string): Lease | undefined {
  if (!ours(path)) return undefined;
  return {
    release: async () => {
      if (ours(path)) unlinkSync(path);
    },
  };
}

/**
 * One writer at a time. On Windows the lease is the installer's named pipe, which the operating
 * system releases when the process exits. Elsewhere it is `library.lock` in the library folder,
 * holding its owner's pid and the time it was taken, published atomically by `link`. A lock whose
 * owner is gone is removed once and the attempt repeated; a lock whose owner is alive refuses, and
 * so does a lock file that cannot be read, because guessing it is stale is how two writers get in.
 * Exclusion is the guarantee this gives. A pid that has been reused by another process leaves a
 * lock that only a person can remove; the refusal names the file.
 */
export async function libraryLock(root: string): Promise<Lease | undefined> {
  if (process.platform === "win32") return pipeLease(root);
  try {
    mkdirSync(root, { recursive: true });
  } catch {
    return undefined;
  }
  const path = join(root, lockName);
  if (publish(path)) return fileLease(path);
  const current = holder(path);
  if (!current || alive(current.pid)) return undefined;
  try {
    unlinkSync(path);
  } catch {
    return undefined;
  }
  return publish(path) ? fileLease(path) : undefined;
}

function listen(name: string) {
  return new Promise<Server | undefined>((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(undefined));
    server.listen(name, () => {
      server.unref();
      resolve(server);
    });
  });
}

async function pipeLease(root: string): Promise<Lease | undefined> {
  const server = await listen(pipe(root));
  if (!server) return undefined;
  const id = randomUUID();
  held.set(id, server);
  return { release: () => release(id) };
}

function release(id: string) {
  return new Promise<void>((resolve) => {
    const server = held.get(id);
    held.delete(id);
    if (server) server.close(() => resolve());
    else resolve();
  });
}
