import { api, authorizedAction, run } from "./client.mjs";

await authorizedAction("clear");
const { statuses } = await api("commits/" + run.head_sha + "/status?per_page=100");
const gate = statuses.find((status) => status.context === "Orchestra / published review");
if (gate?.state !== "success" || gate.creator?.login !== "github-actions[bot]")
  throw Error("Missing successful Orchestra gate on the reviewed commit.");
