import { readFileSync, appendFileSync } from "node:fs";
import { eligible, publishedReview, canAutomate } from "./policy.mjs";

export const gateName = "Orchestra / published review";
const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
export const run = event.workflow_run ?? {
  head_sha: event.pull_request.head.sha,
  head_branch: event.pull_request.head.ref,
  head_repository: event.pull_request.head.repo,
};

export function output(key, value) {
  appendFileSync(process.env.GITHUB_OUTPUT, key + "=" + value + "\n");
}

const retryable = (status) => status === 429 || status >= 500;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function api(
  path,
  payload,
  method = payload ? "POST" : "GET",
  token = process.env.GITHUB_TOKEN,
) {
  const env = process.env;
  const attempts = method === "POST" ? 1 : 5;
  for (let attempt = 1; ; attempt++) {
    const last = attempt >= attempts;
    let response;
    try {
      response = await fetch(env.GITHUB_API_URL + "/repos/" + env.GITHUB_REPOSITORY + "/" + path, {
        method,
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
        },
        body: payload ? JSON.stringify(payload) : undefined,
      });
    } catch (error) {
      if (last) throw error;
    }
    if (response?.ok) return response.json();
    if (response && (last || !retryable(response.status)))
      throw Error(
        "GitHub returned " + response.status + " for " + method + " " + path.split("/")[0],
      );
    await pause(Number(env.GITHUB_RETRY_MS ?? 2000) * 2 ** (attempt - 1));
  }
}

export async function checksPassed(requireReview = false) {
  const required = [
    "verify (ubuntu-latest)",
    "verify (windows-latest)",
    "verify (macos-latest)",
    "scope",
  ];
  if (requireReview) required.push(gateName);
  const latest = new Map();
  for (let page = 1; ; page++) {
    const { check_runs } = await api(
      "commits/" + run.head_sha + "/check-runs?filter=latest&per_page=100&page=" + page,
    );
    for (const job of check_runs) {
      if (job.app?.id !== 15368 || !required.includes(job.name)) continue;
      if (job.id > (latest.get(job.name)?.id ?? 0)) latest.set(job.name, job);
    }
    if (check_runs.length < 100) break;
  }
  return required.every((name) => latest.get(name)?.conclusion === "success");
}

export async function getReview(pr) {
  for (let page = 1; ; page++) {
    const reviews = await api("pulls/" + pr.number + "/reviews?per_page=100&page=" + page);
    const found = publishedReview(reviews, run.head_sha, pr.base.sha);
    if (found || reviews.length < 100) return found;
  }
}

export async function authorizedAction(decision) {
  const env = process.env;
  if (!(await checksPassed(decision === "clear"))) throw Error("Missing successful checks.");
  const path = "pulls/" + env.PR_NUMBER;
  const [pr, review] = await Promise.all([api(path), api(path + "/reviews/" + env.REVIEW_ID)]);
  if (!eligible(pr, run, env.GITHUB_REPOSITORY) || !canAutomate(pr))
    throw Error("PR changed, paused or ineligible for automatic writes.");
  const report = publishedReview([review], run.head_sha, pr.base.sha);
  if (report?.decision !== decision || String(report.review.id) !== env.REVIEW_ID)
    throw Error("Expected current verified review.");
  return { pr, review: report.review };
}
