export function eligible(pr, run, repository) {
  return (
    pr.state === "open" &&
    pr.base.repo.full_name === repository &&
    pr.head.repo?.id === run.head_repository?.id &&
    pr.head.ref === run.head_branch &&
    pr.head.sha === run.head_sha
  );
}

export function marker(sha) {
  return "<!-- orchestra-review:" + sha + " -->";
}

export function canAutomate(pr) {
  return (
    !pr.draft &&
    pr.base.ref === "main" &&
    pr.head.ref !== "main" &&
    pr.head.repo?.id === pr.base.repo.id &&
    pr.user.login === pr.base.repo.owner.login &&
    !pr.labels.some((label) => label.name === "agent:paused")
  );
}

const blocking = ["critical", "high", "medium"];
export function completePatch({ patch, additions, deletions }) {
  if (!patch) return false;
  const lines = patch.split("\n");
  return (
    lines.filter((line) => line.startsWith("+")).length === additions &&
    lines.filter((line) => line.startsWith("-")).length === deletions
  );
}

export function verdict(findings, partial) {
  if (partial) return "partial";
  return findings.some((f) => blocking.includes(f.severity)) ? "fix" : "clear";
}

function gateMarker(base, decision) {
  return "<!-- orchestra-gate:v1:" + base + ":" + decision + " -->";
}

export function publishedReview(reviews, sha, base) {
  for (const review of reviews) {
    if (
      review.user?.login !== "github-actions[bot]" ||
      review.state !== "COMMENTED" ||
      review.commit_id !== sha ||
      !review.body
    )
      continue;
    const lines = review.body.trimEnd().split(/\r?\n/);
    if (lines.at(-1) !== marker(sha)) continue;
    for (const decision of ["clear", "fix", "partial"]) {
      if (lines.at(-2) === gateMarker(base, decision)) return { decision, review };
    }
  }
  return null;
}

export function reviewConfig(model, baseURL) {
  const match = /^([a-z0-9][a-z0-9-]*)\/([a-zA-Z0-9][a-zA-Z0-9_.:/-]*)$/.exec(model);
  if (!match) throw Error("Set MODEL to provider/model");
  const [, provider, name] = match;
  const options = { env: ["PROVIDER_KEY"] };
  if (model === "zai-coding-plan/glm-5.3") {
    options.models = {
      [name]: { body: { reasoning_effort: "low", response_format: { type: "json_object" } } },
    };
  }
  if (baseURL) {
    const url = new URL(baseURL);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
      throw Error("BASE_URL must be a clean HTTPS endpoint");
    options.settings = { baseURL };
  }
  if (provider === "custom") {
    if (!baseURL) throw Error("custom models need BASE_URL");
    options.name = "Orchestra";
    options.package = "@opencode/ai/providers/openai-compatible";
    options.models = { [name]: { name } };
  }
  return {
    providers: { [provider]: options },
    permissions: [{ action: "*", resource: "*", effect: "deny" }],
  };
}

export function findingsFromOutput(output) {
  const events = output
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  if (events.some((e) => e.type === "error" || e.type === "tool_use"))
    throw Error("Unexpected CLI event");
  if (events.filter((e) => e.type === "step_finish").at(-1)?.part?.reason !== "stop")
    throw Error("Incomplete CLI review");
  const text = events
    .filter((e) => e.type === "text")
    .map((e) => e.part.text)
    .join("");
  const { findings } = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  if (!Array.isArray(findings) || findings.length > 8) throw Error("Expected up to eight findings");
  return findings.map(({ severity, location, problem, fix }) => {
    if (![...blocking, "low", "suggestion"].includes(severity)) throw Error("Unknown severity");
    if ([location, problem, fix].some((s) => typeof s !== "string" || !s.trim() || s.length > 700))
      throw Error("Malformed finding");
    return { severity, location, problem, fix };
  });
}

export function reviewBody(sha, findings, partial, base) {
  const plain = (value) =>
    value
      .replace(/[\u0000-\u001f\u007f`<>]/g, " ")
      .replaceAll("@", "＠")
      .trim();
  const lines = ["## Orchestra · Automated review", "Revision `" + sha.slice(0, 12) + "`"];
  if (partial)
    lines.push("**Partial review.** Some files were unavailable or exceeded the size limit.");
  if (!findings.length) lines.push("No concrete defects identified in the reviewed changes.");
  for (const [index, f] of findings.entries()) {
    lines.push(
      "**REV-" +
        String(index + 1).padStart(3, "0") +
        " · " +
        f.severity.toUpperCase() +
        "** · `" +
        plain(f.location) +
        "`\n\n```text\n" +
        plain(f.problem) +
        "\nSuggested fix: " +
        plain(f.fix) +
        "\n```",
    );
  }
  const decision = verdict(findings, partial);
  const messages = {
    clear: "**WE CAN MERGE NOW**",
    fix: "**CHANGES REQUIRED** · Resolve every MEDIUM, HIGH and CRITICAL finding.",
    partial: "**INCOMPLETE REVIEW** · Reduce the diff and rerun validation.",
  };
  lines.push(messages[decision], gateMarker(base, decision) + "\n" + marker(sha));
  return lines.join("\n\n");
}
