import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buttonFingerprint } from "../extension/interface/fingerprint.mjs";
import { version } from "./payload-sources.ts";
import { download, sha256, type Overlay } from "./setup-fast.ts";

const folder = join("extension", "interface", "overlays");
const sources = buttonFingerprint(join("extension", "interface"));

for (const name of readdirSync(folder).filter((file) => file.endsWith(".json"))) {
  const overlay = JSON.parse(readFileSync(join(folder, name), "utf8")) as Overlay;
  if (overlay.fingerprint !== sources)
    throw new Error(name + " was made from other button sources");
  if (!overlay.blob.url.includes("/download/v" + version + "/"))
    throw new Error(name + " points at another release: " + overlay.blob.url);
  const bytes = await download(overlay.blob.url);
  if (bytes.length !== overlay.blob.size || sha256(bytes) !== overlay.blob.sha256)
    throw new Error(name + ": the release asset does not match");
  console.log(name + ": the release asset matches");
}
