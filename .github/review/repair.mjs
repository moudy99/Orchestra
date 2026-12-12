import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { api, authorizedAction, output, run } from "./client.mjs";
import { editable, fixPrefix, blockingIds, applyEdits, repairLimitReached } from "./edits.mjs";

const env = process.env;
const path = (name) => join(env.RUNNER_TEMP, name + ".json");
const load = (name) => JSON.parse(readFileSync(path(name), "utf8"));

async function prepare() {
  const { pr, review } = await authorizedAction("fix");
  const commits = await api("commits?sha=" + run.head_sha + "&per_page=3");
  if (repairLimitReached(commits))
    throw Error("Three consecutive repair commits. Human review required.");
  const changes = await api("pulls/" + pr.number + "/files?per_page=100");
  const paths = new Set(changes.map((f) => f.filename).filter(editable));
  const { tree, truncated } = await api("git/trees/" + commits[0].commit.tree.sha + "?recursive=1");
  if (truncated) throw Error("Incomplete tree.");
  const files = {};
  let remaining = 65000;
  for (const entry of tree) {
    if (!paths.has(entry.path) || entry.mode !== "100644") continue;
    remaining -= entry.size;
    if (remaining < 0) throw Error("Repair requires a smaller change.");
    const blob = await api("git/blobs/" + entry.sha);
    files[entry.path] = new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.from(blob.content, "base64"),
    );
  }
  if (!Object.keys(files).length) throw Error("No supported files to repair.");
  const data = JSON.stringify({ ids: blockingIds(review.body), review: review.body, files });
  if (Buffer.byteLength(data) > 120000) throw Error("Repair input too large.");
  writeFileSync(path("repair"), data);
}

async function push() {
  const { pr, review } = await authorizedAction("fix");
  const { files } = load("repair");
  const ids = blockingIds(review.body);
  const updates = applyEdits(new Map(Object.entries(files)), ids, load("edits"));
  if (!env.REPAIR_PUSH_TOKEN) throw Error("Missing repository repair token.");
  const write = (route, body, method = "POST") => api(route, body, method, env.REPAIR_PUSH_TOKEN);
  const head = await api("git/commits/" + run.head_sha);
  const tree = await write("git/trees", {
    base_tree: head.tree.sha,
    tree: [...updates].map(([path, content]) => ({ path, mode: "100644", type: "blob", content })),
  });
  const identity = { name: "Moudy-Agent", email: "101123413+moudy99@users.noreply.github.com" };
  const commit = await write("git/commits", {
    message: fixPrefix + ids.join(", "),
    tree: tree.sha,
    parents: [run.head_sha],
    author: identity,
    committer: identity,
  });
  await authorizedAction("fix");
  const ref = pr.head.ref.split("/").map(encodeURIComponent).join("/");
  await write("git/refs/heads/" + ref, { sha: commit.sha, force: false }, "PATCH");
  output("sha", commit.sha);
}

async function report() {
  const { ids } = load("repair");
  const pr = await api("pulls/" + env.PR_NUMBER);
  if (pr.head.sha !== env.FIX_SHA) throw Error("Branch advanced before reporting.");
  await api("issues/" + pr.number + "/comments", {
    body: [
      "### Orchestra · Implementation report",
      ...ids.map((id) => "- " + id + " · DONE"),
      "Committed in " + env.FIX_SHA + ". Validation and independent review still required.",
    ].join("\n\n"),
  });
}

if (process.argv[2] === "prepare") await prepare();
else if (process.argv[2] === "push") await push();
else if (process.argv[2] === "report") await report();
else throw Error("Unknown repair command.");
