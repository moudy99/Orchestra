import { useRouter } from "@tanstack/react-router";
import { XIcon } from "lucide-react";
import { useEffect } from "react";
import { Button } from "~/components/ui/button";

const fromKey = "orchestra:workflows-from";

export function rememberWorkflowsOrigin(href: string) {
  sessionStorage.setItem(fromKey, href);
}

export function WorkflowsClose() {
  const router = useRouter();
  useEffect(() => () => sessionStorage.removeItem(fromKey), []);
  const close = () => {
    const from = sessionStorage.getItem(fromKey);
    sessionStorage.removeItem(fromKey);
    router.history.push(from !== null && !from.startsWith("/workflows") ? from : "/");
  };
  return (
    <Button size="icon-sm" variant="ghost" aria-label="Close workflows" onClick={close}>
      <XIcon />
    </Button>
  );
}
