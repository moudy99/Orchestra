import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const composer = "apps/web/src/components/chat/ChatComposer.tsx";
const importAnchor = '} from "./ComposerSpeechButton";';
const slotAnchor = "{speechControls}";
const importLine = 'import { OrchestraButton, orchestraPrompt } from "./OrchestraButton";';
const slot = [
  "<OrchestraButton",
  "  onUse={() => {",
  "    if (!promptRef.current.startsWith(orchestraPrompt))",
  "      applyPromptReplacementStable(0, 0, orchestraPrompt);",
  "  }}",
  "/>",
].join("\n");

export const patches = [
  { id: "P1", file: composer, anchor: importAnchor, insert: importLine, before: false },
  { id: "P2", file: composer, anchor: slotAnchor, insert: slot, before: true },
];

function occurrences(text, anchor) {
  return text.split(anchor).length - 1;
}

export function insertOnce(text, patch) {
  if (text.includes(patch.insert)) return text;
  const found = occurrences(text, patch.anchor);
  if (found !== 1)
    throw new Error(
      "patch " +
        patch.id +
        " expected one anchor in " +
        patch.file +
        " and found " +
        found +
        ": " +
        JSON.stringify(patch.anchor),
    );
  return text.replace(
    patch.anchor,
    patch.before ? patch.insert + "\n" + patch.anchor : patch.anchor + "\n" + patch.insert,
  );
}

export function applyPatches(root) {
  for (const patch of patches) {
    const path = join(root, patch.file);
    writeFileSync(path, insertOnce(readFileSync(path, "utf8"), patch), "utf8");
  }
}
