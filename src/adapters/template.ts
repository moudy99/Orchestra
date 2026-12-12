import { parseTeam } from "./team-schema.ts";
import data from "../../templates/full-team.json" with { type: "json" };
import catalog from "../../templates/catalog.json" with { type: "json" };

export const fullTeam = parseTeam(data);
if (catalog.default !== fullTeam.id || catalog.templates[fullTeam.id] !== "full-team.json")
  throw Error("Full Team must be the default");
