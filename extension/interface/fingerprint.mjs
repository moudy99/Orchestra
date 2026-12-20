import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const sources = ["build.mjs", "fingerprint.mjs", "patches.mjs", "source.mjs", "orchestra"];

function files(folder, path) {
  const full = join(folder, path);
  const entries = readdirSync(full, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const child = path + "/" + entry.name;
    return entry.isDirectory() ? files(folder, child) : [child];
  });
}

function listed(folder, name) {
  return name.includes(".") ? [name] : files(folder, name);
}

export function buttonFingerprint(folder) {
  const hash = createHash("sha256");
  const paths = sources.flatMap((name) => listed(folder, name)).sort();
  for (const path of paths) {
    const text = readFileSync(join(folder, path), "utf8").replaceAll("\r\n", "\n");
    hash.update(path + "\0" + text + "\0");
  }
  return hash.digest("hex");
}
