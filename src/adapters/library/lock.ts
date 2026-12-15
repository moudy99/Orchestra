import { createHash, randomUUID } from "node:crypto";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type Lease = Readonly<{ release: () => Promise<void> }>;

const held = new Map<string, Server>();

function address(root: string) {
  const name = "orchestra-library-" + createHash("sha256").update(root).digest("hex");
  return process.platform === "win32" ? "\\\\.\\pipe\\" + name : join(tmpdir(), name + ".sock");
}

/**
 * The same named-pipe lease the installer takes, under its own name. The operating system releases
 * it when the process exits, so a crashed writer can never leave the library locked.
 */
export function libraryLock(root: string): Promise<Lease | undefined> {
  const name = address(root);
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(undefined));
    server.listen(name, () => {
      server.unref();
      const id = randomUUID();
      held.set(id, server);
      resolve({ release: () => release(id) });
    });
  });
}

function release(id: string) {
  return new Promise<void>((resolve) => {
    const server = held.get(id);
    held.delete(id);
    if (server) server.close(() => resolve());
    else resolve();
  });
}
