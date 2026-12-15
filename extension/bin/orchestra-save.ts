import { reviewProposal, saveProposal } from "../../src/adapters/library/proposals.ts";
import { defineSave, type SaveHost } from "../../src/adapters/t3/save.ts";
import { libraryEnv } from "./env.ts";

export function defineOrchestraSave(rt: Parameters<typeof defineSave>[0], home: string) {
  const env = libraryEnv(home, () => {
    throw new Error("Saving never installs the starter");
  });
  const host: SaveHost = {
    review: (attempt, proposal) => reviewProposal(env, attempt, proposal),
    save: (attempt, proposal, shown) => saveProposal(env, attempt, proposal, shown),
  };
  return defineSave(rt, host);
}
