export type Patch = Readonly<{
  id: string;
  file: string;
  anchor: string;
  insert: string;
  before: boolean;
  replace?: boolean;
}>;

export const composer: string;
export const userMessageRow: string;
export const sidebarRow: string;
export const timelineLogic: string;
export const patches: readonly Patch[];
export function insertOnce(text: string, patch: Patch): string;
export function applyPatches(root: string): void;
