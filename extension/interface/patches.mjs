import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const composer = "apps/web/src/components/chat/ChatComposer.tsx";
export const userMessageRow = "apps/web/src/components/chat/TimelineUserMessageRow.tsx";
export const chatView = "apps/web/src/components/ChatView.tsx";
export const settingsSearch = "apps/web/src/components/settings/settingsSearch.ts";
export const settingsNav = "apps/web/src/components/settings/SettingsSidebarNav.tsx";

const composerImport = '} from "./ComposerSpeechButton";';
const composerSlot = "{speechControls}";
const beforeSend = "const submission = submitComposerDraft({";
const slashBranch = 'if (item.command === "side" || item.command === "btw") {';
const modelSwitch = "{modelSwitch ? (";
const rowImport = 'import { SharedTooltipTrigger } from "../ui/shared-tooltip";';
const viewImport = 'import { m } from "../i18n/messages";';
const footer = "footer={timelineFooter}";

export const patches = [
  {
    id: "P1",
    file: composer,
    anchor: composerImport,
    insert: 'import { OrchestraSwitch, orchestraBeforeSend, orchestraSlash } from "../orchestra";',
    before: false,
  },
  {
    id: "P2",
    file: composer,
    anchor: composerSlot,
    insert:
      "<OrchestraSwitch ctx={{ environmentId, activeThreadId, activeThread, routeKind, draftId, gitCwd }} />",
    before: true,
  },
  {
    id: "P3",
    file: composer,
    anchor: beforeSend,
    insert:
      'if (orchestraBeforeSend({ promptRef, applyPromptReplacementStable, environmentId, activeThreadId, activeThread, routeKind, draftId, gitCwd }) === "cancel") return false;',
    before: true,
  },
  {
    id: "P4",
    file: composer,
    anchor: slashBranch,
    insert:
      "if (orchestraSlash(item.command, { trigger, snapshot, applyPromptReplacement, setComposerHighlightedItemId })) return;",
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
      "    <OrchestraRunNotices environmentId={environmentId} threadId={activeThreadId} />",
      "  </>",
      "}",
    ].join("\n"),
    before: false,
    replace: true,
  },
  {
    id: "P9a",
    file: settingsSearch,
    anchor: '  | "/settings/scheduled-tasks"',
    insert: '  | "/settings/orchestra"',
    before: false,
  },
  {
    id: "P9b",
    file: settingsSearch,
    anchor: '  "/settings/scheduled-tasks": msg("Scheduled tasks"),',
    insert: '  "/settings/orchestra": msg("Orchestra"),',
    before: false,
  },
  {
    id: "P9c",
    file: settingsSearch,
    anchor: '      "/settings/scheduled-tasks",\n    ],',
    insert: '      "/settings/scheduled-tasks",\n      "/settings/orchestra",\n    ],',
    before: false,
    replace: true,
  },
  {
    id: "P9d",
    file: settingsSearch,
    anchor: '  "/settings/scheduled-tasks": null,',
    insert: '  "/settings/orchestra": null,',
    before: false,
  },
  {
    id: "P10a",
    file: settingsNav,
    anchor: "  SmartphoneIcon,",
    insert: "  UsersIcon,",
    before: false,
  },
  {
    id: "P10b",
    file: settingsNav,
    anchor: '  "/settings/scheduled-tasks": CalendarClockIcon,',
    insert: '  "/settings/orchestra": UsersIcon,',
    before: false,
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
