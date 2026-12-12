import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { alreadyReviewed, eligible, reviewBody } from "./policy.mjs";

const env = process.env;
const run = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8")).workflow_run;
const file = (name) => join(env.RUNNER_TEMP, name + ".json");
const load = (name) => JSON.parse(readFileSync(file(name), "utf8"));

async function api(path, payload) {
  const response = await fetch(
    env.GITHUB_API_URL + "/repos/" + env.GITHUB_REPOSITORY + "/" + path,
    {
      method: payload ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + env.GITHUB_TOKEN,
        Accept: "application/vnd.github+json",
      },
      body: payload ? JSON.stringify(payload) : undefined,
    },
  );
  if (!response.ok) throw Error("GitHub returned " + response.status);
  return response.json();
}

async function duplicate(number) {
  for (let page = 1; ; page++) {
    const reviews = await api("pulls/" + number + "/reviews?per_page=100&page=" + page);
    if (alreadyReviewed(reviews, run.head_sha)) return true;
    if (reviews.length < 100) return false;
  }
}

async function prepare() {
  if (!run.head_repository) return;
  const head = run.head_repository.owner.login + ":" + run.head_branch;
  const pulls = await api("pulls?state=open&per_page=100&head=" + encodeURIComponent(head));
  const matches = pulls.filter((p) => eligible(p, run, env.GITHUB_REPOSITORY));
  if (matches.length !== 1) {
    console.log("No unique current pull request. Skipping.");
    return;
  }
  const pr = matches[0];
  if (await duplicate(pr.number)) {
    console.log("Already reviewed.");
    return;
  }
  const files = await api("pulls/" + pr.number + "/files?per_page=100");
  const fresh = await api("pulls/" + pr.number);
  if (!eligible(fresh, run, env.GITHUB_REPOSITORY) || fresh.base.sha !== pr.base.sha) return;
  let remaining = 60000;
  const changes = [];
  for (const { filename, patch } of files) {
    if (!patch || patch.length + filename.length > remaining) continue;
    changes.push({ filename, patch });
    remaining -= patch.length + filename.length;
  }
  if (!changes.length) throw Error("No reviewable text in this diff. Manual review required.");
  const data = {
    number: pr.number,
    base: pr.base.sha,
    partial: changes.length !== fresh.changed_files,
    changes,
  };
  writeFileSync(file("input"), JSON.stringify(data));
  appendFileSync(env.GITHUB_OUTPUT, "ready=true\n");
}

async function publish() {
  const { number, base, partial } = load("input");
  const pr = await api("pulls/" + number);
  if (!eligible(pr, run, env.GITHUB_REPOSITORY) || pr.base.sha !== base) {
    console.log("PR changed. Skipping.");
    return;
  }
  if (await duplicate(number)) return;
  await api("pulls/" + number + "/reviews", {
    event: "COMMENT",
    commit_id: run.head_sha,
    body: reviewBody(run.head_sha, load("findings"), partial),
  });
}

if (process.argv[2] === "prepare") await prepare();
else if (process.argv[2] === "publish") await publish();
else throw Error("Expected prepare or publish");
