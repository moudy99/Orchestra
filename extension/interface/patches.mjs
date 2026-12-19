import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const composer = "apps/web/src/components/chat/ChatComposer.tsx";
export const userMessageRow = "apps/web/src/components/chat/TimelineUserMessageRow.tsx";
export const sidebarRow = "apps/web/src/components/sidebar/SidebarThreadRow.tsx";
export const timeline = "apps/web/src/components/chat/MessagesTimeline.tsx";
export const timelineLogic = "apps/web/src/components/chat/MessagesTimeline.logic.ts";

const composerImport = '} from "./ComposerSpeechButton";';
const composerSlot = "{speechControls}";
const composerHooks = "const primaryEnvironmentId = usePrimaryEnvironmentId();";
const beforeSend = "const submission = submitComposerDraft({";
const oldSend =
  'if (orchestraSend({ promptRef, applyPromptReplacementStable, runtimeMode, phase }) === "cancel") { event?.preventDefault(); return false; }';
const slashCommands = "selectedProviderSlashCommands,";
const modelSwitch = "{modelSwitch ? (";
const rowImport = 'import { SharedTooltipTrigger } from "../ui/shared-tooltip";';
const threadMark =
  "<OrchestraThreadMark environmentId={thread.environmentId} threadId={thread.id} />";

export const patches = [
  {
    id: "P1",
    file: composer,
    anchor: composerImport,
    insert:
      'import { OrchestraSwitch, useOrchestraSend, withOrchestraCommands } from "../orchestra";',
    before: false,
  },
  {
    id: "P2",
    file: composer,
    anchor: composerSlot,
    insert: "<OrchestraSwitch ctx={{ environmentId, activeThreadId, draftId, phase }} />",
    before: true,
  },
  {
    id: "P3a",
    file: composer,
    anchor: composerHooks,
    insert:
      "const orchestraSend = useOrchestraSend({ environmentId, activeThreadId, draftId, gitCwd });",
    before: false,
  },
  {
    id: "P3",
    file: composer,
    anchor: beforeSend,
    insert: oldSend.replace("if (", 'if (submissionTarget === "provider-turn" && '),
    before: true,
  },
  {
    id: "P11",
    file: composer,
    anchor: slashCommands,
    insert: "selectedProviderSlashCommands: withOrchestraCommands(selectedProviderSlashCommands),",
    before: false,
    replace: true,
  },
  {
    id: "P7a",
    file: userMessageRow,
    anchor: rowImport,
    insert: 'import { OrchestraCallDivider } from "../orchestra";',
    before: false,
  },
  {
    id: "P7",
    file: userMessageRow,
    anchor: modelSwitch,
    insert: "<OrchestraCallDivider message={row.message} />",
    before: true,
  },
  {
    id: "P15b",
    file: userMessageRow,
    anchor: 'import ChatMarkdown from "../ChatMarkdown";',
    insert: 'import { OrchestraCallMessage } from "../orchestra";',
    before: false,
  },
  {
    id: "P15",
    file: userMessageRow,
    anchor: "    <ChatMarkdown\n      text={props.text}\n      cwd={props.markdownCwd}",
    insert:
      "    <OrchestraCallMessage text={props.text}>{(text) => <ChatMarkdown\n      text={text}\n      cwd={props.markdownCwd}",
    replace: true,
  },
  {
    id: "P15a",
    file: userMessageRow,
    anchor: "headingLevelOffset={MESSAGE_HEADING_LEVEL}\n    />",
    insert: "headingLevelOffset={MESSAGE_HEADING_LEVEL}\n    />}</OrchestraCallMessage>",
    replace: true,
  },
  {
    id: "P13a",
    file: timeline,
    anchor: 'import { V2EventTimelineRow } from "./TimelineV2EventRow";',
    insert: 'import { OrchestraAgentDivider } from "../orchestra";',
    before: false,
  },
  {
    id: "P13",
    file: timeline,
    anchor: '{row.kind === "event" ? <V2EventTimelineRow row={row} /> : null}',
    insert: "<OrchestraAgentDivider row={row} />",
    before: true,
  },
  {
    id: "P14a",
    file: timelineLogic,
    anchor: 'import * as DateTime from "effect/DateTime";',
    insert: 'import { isOrchestraAgentCard } from "../orchestra/logic";',
    before: false,
  },
  {
    id: "P14",
    file: timelineLogic,
    anchor: "if (batch.some((entry) => isLiveSubagentTurnItem(entry.projectedItem.item))) {",
    insert:
      'if (batch.some(({ projectedItem: { item } }) => isLiveSubagentTurnItem(item) || (item.type === "subagent" && isOrchestraAgentCard(item)))) {',
    before: false,
    replace: true,
  },
  {
    id: "P12a",
    file: sidebarRow,
    anchor: rowImport,
    insert: 'import { OrchestraThreadMark } from "../orchestra";',
    before: false,
  },
  {
    id: "P12",
    file: sidebarRow,
    anchor: "{draftIndicator}\n            {title}",
    insert: threadMark,
    before: true,
  },
  {
    id: "P12b",
    file: sidebarRow,
    anchor:
      '{draftIndicator}\n              {renderLine("top", topTokens.slice(0, leadingTopTokens))}',
    insert: threadMark,
    before: true,
  },
];

function occurrences(text, anchor) {
  return text.split(anchor).length - 1;
}

function applied(patch) {
  if (patch.replace) return patch.insert;
  return patch.before ? patch.insert + "\n" + patch.anchor : patch.anchor + "\n" + patch.insert;
}

// T3 0.1.17 moved the model note, renders display text with secret links,
// and limits the number of ordinary agent cards kept inline.
const nextAnchors = {
  P7: { anchor: "{specialRow ? (" },
  P15: {
    anchor: "    <ChatMarkdown\n      text={text}\n      cwd={props.markdownCwd}",
    insert:
      "    <OrchestraCallMessage text={text}>{(text) => <ChatMarkdown\n      text={text}\n      cwd={props.markdownCwd}",
  },
  P14: {
    anchor:
      "batch.length <= INLINE_AGENT_LIMIT &&\n      batch.some((entry) => isLiveSubagentTurnItem(entry.projectedItem.item))",
    insert:
      'batch.some(({ projectedItem: { item } }) => item.type === "subagent" && isOrchestraAgentCard(item)) ||\n      (batch.length <= INLINE_AGENT_LIMIT && batch.some((entry) => isLiveSubagentTurnItem(entry.projectedItem.item)))',
  },
};

export function insertOnce(text, patch) {
  if (patch.id === "P3" && text.includes(oldSend + "\n" + beforeSend))
    text = text.replace(oldSend, patch.insert);
  const alternate = nextAnchors[patch.id];
  if (alternate && !text.includes(patch.anchor) && !text.includes(applied(patch)))
    patch = { ...patch, ...alternate };
  const result = applied(patch);
  if (text.includes(result)) return text;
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
  return text.replace(patch.anchor, result);
}

export function applyPatches(root) {
  for (const patch of patches) {
    const path = join(root, patch.file);
    writeFileSync(path, insertOnce(readFileSync(path, "utf8"), patch), "utf8");
  }
}
