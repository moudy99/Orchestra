import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { buttonFingerprint } from "../extension/interface/fingerprint.mjs";
import { entryMark, sha256, t3Archive, withClient, type OverlayFile } from "./setup-fast.ts";
import { interfaceMarker } from "./setup-host.ts";
import { version } from "./payload-sources.ts";

const repository = "https://github.com/moudy99/Orchestra";
const t3 = process.argv[process.argv.indexOf("--t3") + 1] ?? "";
const local = process.env.LOCALAPPDATA ?? "";
const work = resolve(".run", "overlay");
const out = join(work, "button-" + t3);
const blobName = "orchestra-button-" + t3 + ".br";

function stop(message: string): never {
  console.error("make-overlay stopped: " + message);
  process.exit(1);
}

function files(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((item) => {
    const path = join(folder, item.name);
    return item.isDirectory() ? files(path) : [relative(out, path).split(sep).join("/")];
  });
}

function build() {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const script = resolve("extension", "interface", "build.mjs");
  const args = [script, "--t3", t3, "--portable", "--out", out, "--work", join(work, "t3code")];
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.status !== 0) stop("the portable build failed");
}

function checkEntry(path: string, text: string) {
  const loose = text.split(entryMark).length - 1;
  const quoted = ['"', "`"].reduce(
    (sum, mark) => sum + text.split(mark + entryMark + mark).length - 1,
    0,
  );
  if (loose !== quoted) stop(path + " uses the entry outside a plain string");
  if (loose > 0 && !path.endsWith(".js")) stop(path + " carries the entry but is not JavaScript");
  return loose > 0;
}

function describe(paths: readonly string[]) {
  const home = [homedir(), homedir().replaceAll("\\", "/"), homedir().replaceAll("\\", "\\\\")];
  return withClient(t3Archive(join(local, "Orchestra")), (read) =>
    paths.map((path) => {
      const bytes = readFileSync(join(out, path));
      const text = bytes.toString("utf8");
      if (home.some((folder) => text.includes(folder))) stop(path + " names this PC's home folder");
      const hash = sha256(bytes);
      const same = read(path);
      const from: OverlayFile["from"] = same && sha256(same) === hash ? "t3" : "blob";
      const entry = checkEntry(path, text);
      return { path, sha256: hash, size: bytes.length, from, ...(entry ? { entry } : {}) };
    }),
  );
}

function main() {
  if (!/^\d+\.\d+\.\d+$/.test(t3)) stop("give the T3 Code version with --t3");
  build();
  const marker = JSON.parse(readFileSync(join(out, interfaceMarker), "utf8"));
  if (marker.fingerprint !== buttonFingerprint(resolve("extension", "interface")))
    stop("the build does not match the button sources");
  const listed: OverlayFile[] = describe(
    files(out)
      .filter((path) => path !== interfaceMarker)
      .sort(),
  );
  if (!listed.some((file) => file.entry)) stop("no built file carries the entry");
  const shipped = listed.filter((file) => file.from === "blob");
  const joined = Buffer.concat(shipped.map((file) => readFileSync(join(out, file.path))));
  const packed = brotliCompressSync(joined, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_SIZE_HINT]: joined.length,
    },
  });
  writeFileSync(join(work, blobName), packed);
  const { entry: _entry, ...rest } = marker;
  const overlay = {
    t3,
    fingerprint: marker.fingerprint,
    blob: {
      url: repository + "/releases/download/v" + version + "/" + blobName,
      sha256: sha256(packed),
      size: packed.length,
    },
    marker: rest,
    files: listed,
  };
  const folder = resolve("extension", "interface", "overlays");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, t3 + ".json"), JSON.stringify(overlay, null, 1) + "\n");
  const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1) + " MB";
  console.log(
    listed.length - shipped.length + " files from T3 Code, " + shipped.length + " in the download",
  );
  console.log("Upload " + join(work, blobName) + " (" + mb(packed.length) + ") to v" + version);
}

main();
