import type { ReactNode } from "react";
import { orchestraEntry } from "./entry";
import { quietCall } from "./logic";
import { OrchestraLogo } from "./OrchestraLogo";

export function OrchestraCallMessage(props: {
  text: string;
  children: (text: string) => ReactNode;
}) {
  const call = quietCall(props.text, orchestraEntry);
  if (call === null) return props.children(props.text);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <OrchestraLogo className="size-4 shrink-0" />
        <span className="truncate">Orchestra · {call.name}</span>
      </span>
      {call.request.trim().length > 0 ? props.children(call.request) : null}
    </div>
  );
}
