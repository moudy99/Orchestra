import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { brotliCompressSync } from "node:zlib";
import { buttonFingerprint } from "../extension/interface/fingerprint.mjs";
import {
  assemble,
  overlayFor,
  clientFolder,
  entryMark,
  sha256,
  t3Archive,
  withClient,
  type Overlay,
  type OverlayFile,
} from "../scripts/setup-fast.ts";
import { interfaceMarker, type Places } from "../scripts/setup-host.ts";

type Tree = { files: Record<string, Tree | { size: number; offset: string }> };

function asar(path: string, contents: Record<string, string>) {
  const root: Tree = { files: {} };
  const chunks: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(contents)) {
    const parts = (clientFolder + "/" + name).split("/");
    let node = root;
    for (const part of parts.slice(0, -1)) node = (node.files[part] ??= { files: {} }) as Tree;
    const bytes = Buffer.from(text);
    node.files[parts.at(-1) ?? ""] = { size: bytes.length, offset: String(offset) };
    chunks.push(bytes);
    offset += bytes.length;
  }
  const json = Buffer.from(JSON.stringify(root));
  const head = Buffer.alloc(16);
  head.writeUInt32LE(4, 0);
  head.writeUInt32LE(json.length + 8, 4);
  head.writeUInt32LE(json.length + 4, 8);
  head.writeUInt32LE(json.length, 12);
  writeFileSync(path, Buffer.concat([head, json, ...chunks]));
}

function described(path: string, text: string, from: OverlayFile["from"]): OverlayFile {
  const bytes = Buffer.from(text);
  const entry = text.includes(entryMark) ? { entry: true } : {};
  return { path, sha256: sha256(bytes), size: bytes.length, from, ...entry };
}

const t3Files = { "index.html": "<html>t3</html>", "assets/shared-a1.js": "shared()" };
const ours = {
  "index.html": "<html>orchestra</html>",
  "assets/main-b2.js": 'const e="' + entryMark + '";const f=`' + entryMark + "`;",
};

function scene() {
  const base = mkdtempSync(join(tmpdir(), "orchestra-fast-"));
  const root = join(base, "Local", "Orchestra");
  const archive = join(base, "t3", "server.asar");
  process.env.ORCHESTRA_T3_ARCHIVE = archive;
  mkdirSync(join(archive, ".."), { recursive: true });
  asar(archive, t3Files);
  const files = [
    described("assets/shared-a1.js", t3Files["assets/shared-a1.js"], "t3"),
    described("assets/main-b2.js", ours["assets/main-b2.js"], "blob"),
    described("index.html", ours["index.html"], "blob"),
  ];
  const packed = brotliCompressSync(
    Buffer.concat(
      files
        .filter((f) => f.from === "blob")
        .map((f) => Buffer.from(ours[f.path as keyof typeof ours])),
    ),
  );
  const overlay: Overlay = {
    t3: "0.1.17",
    fingerprint: "f".repeat(64),
    blob: { url: "https://example.test/button.br", sha256: sha256(packed), size: packed.length },
    marker: { host: "0.1.17", builtFor: "0.1.17", fingerprint: "f".repeat(64), ui: 2 },
    files,
  };
  const asked: string[] = [];
  const job = {
    overlay,
    archive,
    staging: join(root, "build", "button-0.1.17"),
    out: join(root, "interface", "0.1.17"),
    entry:
      'C:\\Users\\Zoë "Q" O$\'Neil $& `${x}` $y\\AppData\\Local\\Orchestra\\active\\conduct.md',
    download: async (url: string) => {
      asked.push(url);
      return new Uint8Array(packed);
    },
  };
  return { job, asked, packed, root };
}

test("the asar reader returns T3 Code's bundled client files", () => {
  const { job } = scene();
  withClient(job.archive, (read) => {
    assert.equal(read("index.html")?.toString(), "<html>t3</html>");
    assert.equal(read("assets/shared-a1.js")?.toString(), "shared()");
    assert.equal(read("assets/missing.js"), undefined);
    assert.equal(read("assets"), undefined);
  });
});

test("the quick setup combines T3 Code's files with the download and fills in the entry", async () => {
  const { job, asked } = scene();
  await assemble(job);
  assert.deepEqual(asked, ["https://example.test/button.br"]);
  assert.equal(readFileSync(join(job.out, "assets", "shared-a1.js"), "utf8"), "shared()");
  assert.equal(readFileSync(join(job.out, "index.html"), "utf8"), "<html>orchestra</html>");
  const main = readFileSync(join(job.out, "assets", "main-b2.js"), "utf8");
  const values = new Function(main + "return [e, f];")() as string[];
  assert.deepEqual(values, [job.entry, job.entry]);
  const marker = JSON.parse(readFileSync(join(job.out, interfaceMarker), "utf8"));
  assert.equal(marker.entry, job.entry);
  assert.equal(marker.fingerprint, "f".repeat(64));
  assert.equal(marker.overlay, "https://example.test/button.br");
  assert.equal(existsSync(job.staging), false);
  assert.equal(existsSync(job.out + ".old"), false);
});

test("a changed download, T3 file or unsafe path stops the quick setup and keeps the earlier button", async () => {
  const earlier = (job: ReturnType<typeof scene>["job"]) => {
    mkdirSync(job.out, { recursive: true });
    writeFileSync(join(job.out, interfaceMarker), "{}");
    writeFileSync(join(job.out, "index.html"), "earlier");
  };
  const tampered = scene();
  earlier(tampered.job);
  const bad = { ...tampered.job, download: async () => new Uint8Array([1, 2, 3]) };
  await assert.rejects(assemble(bad), /does not match the release/);
  assert.equal(readFileSync(join(tampered.job.out, "index.html"), "utf8"), "earlier");
  assert.equal(existsSync(tampered.job.staging), false);
  const t3Changed = scene();
  asar(t3Changed.job.archive, { ...t3Files, "assets/shared-a1.js": "changed()" });
  await assert.rejects(assemble(t3Changed.job), /shared-a1\.js does not match/);
  assert.deepEqual(t3Changed.asked, []);
  const unsafe = scene();
  const files = unsafe.job.overlay.files.map((file) =>
    file.from === "t3" ? { ...file, path: "../shared-a1.js" } : file,
  );
  const escape = { ...unsafe.job, overlay: { ...unsafe.job.overlay, files } };
  await assert.rejects(assemble(escape), /unsafe path: \.\.\/shared-a1\.js/);
  const foreign = scene();
  mkdirSync(foreign.job.out, { recursive: true });
  writeFileSync(join(foreign.job.out, "notes.txt"), "mine");
  await assert.rejects(assemble(foreign.job), /not made by Orchestra/);
  assert.equal(readFileSync(join(foreign.job.out, "notes.txt"), "utf8"), "mine");
});

test("the T3 archive sits in the per-user Programs folder beside Orchestra's", (t) => {
  const previous = process.env.ORCHESTRA_T3_ARCHIVE;
  process.env.ORCHESTRA_T3_ARCHIVE = "";
  t.after(() => {
    if (previous === undefined) delete process.env.ORCHESTRA_T3_ARCHIVE;
    else process.env.ORCHESTRA_T3_ARCHIVE = previous;
  });
  const root = join("C:", "Users", "u", "AppData", "Local", "Orchestra");
  assert.equal(
    t3Archive(root, "win32"),
    join("C:", "Users", "u", "AppData", "Local", "Programs", "t3code", "resources", "server.asar"),
  );
  const mac = t3Archive("/Users/u/Library/Application Support/Orchestra", "darwin");
  assert.ok(mac.startsWith("/Applications/"));
  assert.ok(mac.endsWith("/Contents/Resources/app.asar"));
});

test("setup picks an overlay only for this T3 Code, these button sources and a present archive", () => {
  const { job, root } = scene();
  const places: Places = {
    root,
    t3Home: join(root, "..", "t3"),
    hostVersion: "0.1.17",
    serverVersion: "0.1.17",
    architecture: "x64",
    cli: () => "",
    stopRuns: false,
  };
  const sources = join(root, "versions", "3.6.0", "interface");
  mkdirSync(join(sources, "orchestra"), { recursive: true });
  for (const name of [
    "build.mjs",
    "fingerprint.mjs",
    "patches.mjs",
    "source.mjs",
    "orchestra/a.ts",
  ])
    writeFileSync(join(sources, name), name);
  const write = (overlay: object) => {
    mkdirSync(join(sources, "overlays"), { recursive: true });
    writeFileSync(join(sources, "overlays", "0.1.17.json"), JSON.stringify(overlay));
  };
  assert.equal(overlayFor(places, "3.6.0"), undefined);
  const fingerprint = buttonFingerprint(sources);
  write({ ...job.overlay, fingerprint });
  assert.equal(overlayFor(places, "3.6.0")?.fingerprint, fingerprint);
  write({ ...job.overlay, fingerprint, t3: "0.1.16" });
  assert.equal(overlayFor(places, "3.6.0"), undefined);
  write(job.overlay);
  assert.equal(overlayFor(places, "3.6.0"), undefined);
  writeFileSync(join(sources, "overlays", "0.1.17.json"), "{");
  assert.equal(overlayFor(places, "3.6.0"), undefined);
  write({ ...job.overlay, fingerprint });
  rmSync(job.archive);
  assert.equal(overlayFor(places, "3.6.0"), undefined);
});
