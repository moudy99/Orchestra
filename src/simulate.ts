import { parseTeam } from "./adapters/team-schema.ts";
import { fullTeam } from "./adapters/template.ts";
import { decodeEvents } from "./adapters/events.ts";
import { replay } from "./application/replay.ts";

export function simulate(inputs: readonly unknown[], team: unknown = fullTeam) {
  return replay(parseTeam(team), decodeEvents(inputs));
}
