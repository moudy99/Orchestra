import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { OrchestraLogo } from "./OrchestraLogo";
import { useOrchestraEnabled, useSharedRunIndex, useThreadOrchestration } from "./state";

export function OrchestraThreadMark(props: { environmentId: string; threadId: string }) {
  const [enabled] = useOrchestraEnabled(props.environmentId, props.threadId);
  const [entry] = useThreadOrchestration(props.environmentId, props.threadId);
  const runs = useSharedRunIndex();
  const used =
    enabled || entry?.ticket !== undefined || runs.some((run) => run.thread === props.threadId);
  if (!used) return null;
  return (
    <SharedTooltipTrigger
      render={
        <span
          role="img"
          aria-label="Uses Orchestra"
          className="inline-flex shrink-0 items-center"
        />
      }
      label="Uses Orchestra"
    >
      <OrchestraLogo className="size-5" />
    </SharedTooltipTrigger>
  );
}
