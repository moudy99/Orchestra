import type { EnvironmentId, ThreadId, WorkflowQuestion } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { UsersIcon } from "lucide-react";
import { useCallback, useMemo } from "react";
import { TimelineSystemDivider } from "~/components/chat/TimelineSystemDivider";
import { WorkflowQuestionCard } from "~/components/workflows/WorkflowRunFeed";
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
  const navigate = useNavigate();
  const shells = useThreadShells();
  const { run, questions, detail } = useThreadRun(environmentId, threadId, entry);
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
  const openThread = (thread: string, environment: string = environmentId) =>
    void navigate({
      to: "/$environmentId/$threadId",
      params: { environmentId: environment, threadId: thread },
    });
  return (
    <div className="flex flex-col">
      {notices.map((notice) => (
        <NoticeRow
          key={notice.key}
          environmentId={environmentId}
          notice={notice}
          question={questions.find((item) => "question-" + item.name === notice.key)}
          onOpen={openThread}
        />
      ))}
    </div>
  );
}

function NoticeRow(props: {
  environmentId: EnvironmentId;
  notice: Notice;
  question: WorkflowQuestion | undefined;
  onOpen: (thread: string, environment?: string) => void;
}) {
  const { environmentId, notice, question, onOpen } = props;
  const divider = <NoticeDivider environmentId={environmentId} notice={notice} onOpen={onOpen} />;
  if (question !== undefined)
    return (
      <div className="my-2 max-w-3xl">
        <WorkflowQuestionCard
          environmentId={environmentId}
          question={question}
          onOpenThread={(target) => onOpen(target.threadId, target.environmentId ?? undefined)}
        />
      </div>
    );
  if (!notice.approval || notice.thread === undefined) return divider;
  return (
    <AgentApproval
      environmentId={environmentId}
      thread={notice.thread}
      label={notice.label}
      onOpen={onOpen}
      fallback={divider}
    />
  );
}

function NoticeDivider(props: {
  environmentId: EnvironmentId;
  notice: Notice;
  onOpen: (thread: string) => void;
}) {
  const { notice } = props;
  const thread = notice.thread;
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
      {...(thread === undefined
        ? {}
        : { actionLabel: "Open", onAction: () => props.onOpen(thread) })}
    />
  );
}
