import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { UsersIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { TimelineSystemDivider } from "~/components/chat/TimelineSystemDivider";
import { useThreadShell, useThreadShells } from "~/state/entities";
import { AgentApproval } from "./AgentApproval";
import {
  agentWaits,
  findOrchestration,
  noticesOf,
  parseCall,
  type Call,
  type Notice,
  type ThreadEntry,
} from "./logic";
import { ModelBadge } from "./ModelBadge";
import { OrchestraWindow } from "./OrchestraWindow";
import { useLibrary, useThreadOrchestration } from "./state";
import { useAutoApproval, useThreadRun } from "./useThreadRun";

type Message = { readonly text?: string | null } | null | undefined;

export function OrchestraRunNotices(props: {
  environmentId: EnvironmentId;
  threadId: ThreadId | null;
  message: Message;
}) {
  const parsed = parseCall(props.message?.text ?? "");
  if (!parsed.ok || props.threadId === null) return null;
  return (
    <CallNotices environmentId={props.environmentId} threadId={props.threadId} call={parsed.call} />
  );
}

function entryOf(call: Call): ThreadEntry {
  return {
    orchestration: call.orchestration,
    revision: call.revision,
    ticket: call.ticket,
    requestSha256: call.requestSha256,
  };
}

function CallNotices(props: { environmentId: EnvironmentId; threadId: ThreadId; call: Call }) {
  const { environmentId, threadId, call } = props;
  const [stored, setStored] = useThreadOrchestration(environmentId, threadId);
  const latest = stored?.ticket === call.ticket ? stored : null;
  const entry = latest ?? entryOf(call);
  const ref = useMemo(() => ({ environmentId, threadId }), [environmentId, threadId]);
  const runtimeMode = useThreadShell(ref)?.runtimeMode ?? "approval-required";
  const library = useLibrary(null);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const shells = useThreadShells();
  const { run, detail } = useThreadRun(environmentId, threadId, entry);
  const onApproved = useCallback(
    (mode: string) =>
      setStored((current) => (current === null ? null : { ...current, approved: mode })),
    [setStored],
  );
  useAutoApproval(environmentId, detail, runtimeMode, latest, onApproved);
  if (detail === null) return null;
  const orchestration = findOrchestration(library.snapshot, entry.orchestration);
  const waits = agentWaits(shells, environmentId, run?.runId ?? null);
  const notices = noticesOf(detail, orchestration, latest?.approved, entry.models, waits);
  const openThread = (thread: string) =>
    void navigate({ to: "/$environmentId/$threadId", params: { environmentId, threadId: thread } });
  const divider = (notice: Notice) => (
    <NoticeDivider
      key={notice.key}
      environmentId={environmentId}
      notice={notice}
      onOpen={openThread}
      onAnswer={() => setOpen(true)}
    />
  );
  return (
    <div className="flex flex-col">
      {notices.map((notice) =>
        notice.approval && notice.thread !== undefined ? (
          <AgentApproval
            key={notice.key}
            environmentId={environmentId}
            thread={notice.thread}
            label={notice.label}
            onOpen={openThread}
            fallback={divider(notice)}
          />
        ) : (
          divider(notice)
        ),
      )}
      <OrchestraWindow
        open={open}
        onOpenChange={setOpen}
        environmentId={environmentId}
        snapshot={library.snapshot}
        tab="runs"
        thread={run === null ? null : { runId: run.runId }}
      />
    </div>
  );
}

function actionOf(notice: Notice, onOpen: (thread: string) => void, onAnswer: () => void) {
  const thread = notice.thread;
  if (thread !== undefined) return { actionLabel: "Open", onAction: () => onOpen(thread) };
  return notice.tone === "waiting" ? { actionLabel: "Answer", onAction: onAnswer } : {};
}

function NoticeDivider(props: {
  environmentId: EnvironmentId;
  notice: Notice;
  onOpen: (thread: string) => void;
  onAnswer: () => void;
}) {
  const { notice } = props;
  const action = actionOf(notice, props.onOpen, props.onAnswer);
  return (
    <TimelineSystemDivider
      label={notice.label}
      icon={UsersIcon}
      {...(notice.tone === "stopped" ? { tone: "danger" as const } : {})}
      detail={
        notice.model ? (
          <ModelBadge environmentId={props.environmentId} model={notice.model} />
        ) : (
          notice.detail || null
        )
      }
      {...action}
    />
  );
}
