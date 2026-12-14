import { UsersIcon } from "lucide-react";

import { ComposerControl, ComposerControlIcon } from "./ComposerControl";

export const orchestraPrompt =
  "Use Orchestra for this request. Before anything else, read and follow __ORCHESTRA_ENTRY__\n\nRequest: ";

export function OrchestraButton(props: { onUse: () => void }) {
  return (
    <ComposerControl
      aria-label="Run this request with the Orchestra Full Team"
      title="Orchestra: an analyst agrees the scope with you, then a planner, coder, reviewer and testers do the work"
      onClick={props.onUse}
    >
      <ComposerControlIcon icon={UsersIcon} />
      <span data-composer-control-label>Orchestra</span>
    </ComposerControl>
  );
}
