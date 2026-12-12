import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { api, checksPassed, gateName, getReview, output, run } from "./client.mjs";
import { canAutomate, completePatch, eligible, reviewBody } from "./policy.mjs";

const env = process.env;
const file = (name) => join(env.RUNNER_TEMP, name + ".json");
const load = (name) => JSON.parse(readFileSync(file(name), "utf8"));

async function startCheck() {
  const check = await api("check-runs", {
    name: gateName,
    status: "in_progress",
    head_sha: run.head_sha,
    details_url:
      env.GITHUB_SERVER_URL + "/" + env.GITHUB_REPOSITORY + "/actions/runs/" + env.GITHUB_RUN_ID,
    output: {
      title: "Reviewer agent",
      summary: "Reviewing this commit and verifying publication.",
    },
  });
  output("check_id", check.id);
}

function finishCheck(conclusion, summary) {
  return api(
    "check-runs/" + env.CHECK_ID,
    {
      status: "completed",
      conclusion,
      output: { title: "Reviewer agent", summary },
    },
    "PATCH",
  );
}

async function verifyPublication() {
  const pr = await api("pulls/" + env.PR_NUMBER);
  const current = env.REVIEW_JOB_STATUS === "success" && eligible(pr, run, env.GITHUB_REPOSITORY);
  const report = current && (await getReview(pr));
  if (!report || !(await checksPassed())) {
    await finishCheck("failure", "Missing current review or required checks. Rerun Validation.");
    throw Error("Could not verify the PR review and required checks.");
  }
  const { decision, review } = report;
  const descriptions = {
    clear: "Verified complete review. No blocking findings.",
    fix: "Resolve MEDIUM, HIGH or CRITICAL findings and push fixes.",
    partial: "Incomplete review. Split the changes into reviewable text diffs.",
  };
  await finishCheck(
    decision === "clear" ? "success" : "failure",
    descriptions[decision] + " [Read review](" + review.html_url + ")",
  );
  output("review_id", review.id);
  output("action", canAutomate(pr) ? decision : "hold");
  console.log(descriptions[decision]);
}

async function prepare() {
  if (!run.head_repository || !(await checksPassed())) {
    console.log("Waiting for successful Validation and Spec scope on this commit.");
    return;
  }
  const head = run.head_repository.owner.login + ":" + run.head_branch;
  const pulls = await api("pulls?state=open&per_page=100&head=" + encodeURIComponent(head));
  const matches = pulls.filter((p) => eligible(p, run, env.GITHUB_REPOSITORY));
  if (matches.length !== 1) {
    console.log("No unique current pull request. Skipping.");
    return;
  }
  const pr = matches[0];
  output("number", pr.number);
  await startCheck();
  if (await getReview(pr)) {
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
  if (!changes.length) throw Error("No reviewable text in this diff. Split the PR.");
  const data = {
    number: pr.number,
    base: pr.base.sha,
    partial: changes.length !== fresh.changed_files || !files.every(completePatch),
    changes,
  };
  writeFileSync(file("input"), JSON.stringify(data));
  output("ready", true);
}

async function publish() {
  const { number, base, partial } = load("input");
  const pr = await api("pulls/" + number);
  if (!eligible(pr, run, env.GITHUB_REPOSITORY) || pr.base.sha !== base) {
    console.log("PR changed. Skipping.");
    return;
  }
  if (await getReview(pr)) return;
  await api("pulls/" + number + "/reviews", {
    event: "COMMENT",
    commit_id: run.head_sha,
    body: reviewBody(run.head_sha, load("findings"), partial, base),
  });
}

if (process.argv[2] === "prepare") await prepare();
else if (process.argv[2] === "publish") await publish();
else if (process.argv[2] === "status") await verifyPublication();
else throw Error("Expected prepare, publish or status");
