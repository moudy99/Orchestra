import { TimelineSystemDivider } from "./TimelineSystemDivider";

export function OrchestraProbeDivider({ label, detail }: { label: string; detail?: string }) {
  return <TimelineSystemDivider label={label} detail={detail} />;
}
