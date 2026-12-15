import { UsersIcon } from "lucide-react";
import { TimelineSystemDivider } from "~/components/chat/TimelineSystemDivider";
import { parseCall } from "./logic";

export function OrchestraCallDivider(props: {
  message: { readonly text?: string | null } | null | undefined;
}) {
  const text = props.message?.text ?? "";
  const parsed = parseCall(text);
  if (!parsed.ok) return null;
  const name = text.split("\n")[0]?.replace("🎼 Orchestra · ", "") ?? parsed.call.orchestration;
  return <TimelineSystemDivider label={"Orchestra · " + name} icon={UsersIcon} />;
}
