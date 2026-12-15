import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const composer = "apps/web/src/components/chat/ChatComposer.tsx";
export const userMessageRow = "apps/web/src/components/chat/TimelineUserMessageRow.tsx";
export const chatView = "apps/web/src/components/ChatView.tsx";
export const workflowsPage = "apps/web/src/components/workflows/WorkflowsPage.tsx";

const composerImport = '} from "./ComposerSpeechButton";';
const composerSlot = "{speechControls}";
const composerHooks = "const primaryEnvironmentId = usePrimaryEnvironmentId();";
const beforeSend = "const submission = submitComposerDraft({";
const modelSwitch = "{modelSwitch ? (";
const rowImport = 'import { SharedTooltipTrigger } from "../ui/shared-tooltip";';
const viewImport = 'import { m } from "../i18n/messages";';
const footer = "footer={timelineFooter}";
const pageImport = 'import { WorkflowInbox } from "./WorkflowInbox";';
const pageHeaderEnd = "          </WorkspacePageHeader>";

export const patches = [
  {
    id: "P1",
    file: composer,
    anchor: composerImport,
    insert: 'import { OrchestraSwitch, useOrchestraSend } from "../orchestra";',
    before: false,
  },
  {
    id: "P2",
    file: composer,
    anchor: composerSlot,
    insert: "<OrchestraSwitch ctx={{ environmentId, activeThreadId, draftId }} />",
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
    insert:
      'if (orchestraSend({ promptRef, applyPromptReplacementStable, routeKind, activeThread }) === "cancel") { event?.preventDefault(); return false; }',
    before: true,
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
    id: "P8a",
    file: chatView,
    anchor: viewImport,
    insert: 'import { OrchestraRunNotices } from "./orchestra";',
    before: false,
  },
  {
    id: "P8",
    file: chatView,
    anchor: footer,
    insert: [
      "footer={",
      "  <>",
      "    {timelineFooter}",
      '    <OrchestraRunNotices environmentId={environmentId} threadId={activeThreadId} runtimeMode={(isServerThread ? activeThread?.runtimeMode : undefined) ?? "approval-required"} />',
      "  </>",
      "}",
    ].join("\n"),
    before: false,
    replace: true,
  },
  {
    id: "P12a",
    file: workflowsPage,
    anchor: pageImport,
    insert: 'import { WorkflowsClose } from "../orchestra";',
    before: false,
  },
  {
    id: "P12",
    file: workflowsPage,
    anchor: pageHeaderEnd,
    insert: "<WorkflowsClose />",
    before: true,
  },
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
  let applied = patch.anchor + "\n" + patch.insert;
  if (patch.replace) applied = patch.insert;
  else if (patch.before) applied = patch.insert + "\n" + patch.anchor;
  return text.replace(patch.anchor, applied);
}

export function applyPatches(root) {
  for (const patch of patches) {
    const path = join(root, patch.file);
    writeFileSync(path, insertOnce(readFileSync(path, "utf8"), patch), "utf8");
  }
}
