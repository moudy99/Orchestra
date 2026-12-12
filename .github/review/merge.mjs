import { api, authorizedAction, gateName, run } from "./client.mjs";

await authorizedAction("clear");
const { check_runs } = await api("commits/" + run.head_sha + "/check-runs?per_page=100");
const gates = check_runs.filter((check) => check.name === gateName && check.app?.id === 15368);
if (gates.length !== 1 || gates[0].conclusion !== "success")
  throw Error("Missing successful Orchestra gate on the reviewed commit.");
