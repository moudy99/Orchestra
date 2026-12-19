import { lstatSync, readFileSync } from "node:fs";

const staleLockMs = 5 * 60_000;

function alive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}

export function stale(path: string) {
  const found = lstatSync(path, { throwIfNoEntry: false });
  if (found === undefined) return false;
  let owner: number;
  try {
    owner = Number(readFileSync(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
  if (Number.isInteger(owner) && owner > 0 && owner <= 0x7fffffff) return !alive(owner);
  return Date.now() - found.mtimeMs > staleLockMs;
}
