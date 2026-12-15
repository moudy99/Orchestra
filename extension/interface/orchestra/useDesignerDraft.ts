import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { sortScopedProjectsForSidebar } from "~/components/Sidebar.logic";
import { useNewThreadHandler } from "~/hooks/useHandleNewThread";
import { readProject, useProjects, useVisibleThreadShells } from "~/state/entities";

/**
 * Starts a draft in the most recent project with a command already in its composer.
 * `useNewThreadHandler` navigates to the draft and keeps text the user already wrote.
 */
export function useDesignerDraft() {
  const projects = useProjects();
  const threads = useVisibleThreadShells();
  const newThread = useNewThreadHandler();
  const recent =
    sortScopedProjectsForSidebar(
      projects.filter((project) => project.archivedAt === null || project.archivedAt === undefined),
      threads,
      "updated_at",
    )[0] ?? null;
  const ref = recent === null ? null : scopeProjectRef(recent.environmentId, recent.id);
  return {
    ready: ref !== null && readProject(ref) !== null,
    async start(command: string) {
      if (ref === null || readProject(ref) === null) return false;
      const opened = await newThread(ref, { prompt: command + " " });
      return opened !== null;
    },
  };
}
