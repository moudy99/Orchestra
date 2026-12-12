import { readFileSync, writeFileSync } from "node:fs";
import { portableJSON } from "./compile-team.ts";
const output = "templates/full-team.json";
const json = portableJSON("templates/full-team");
if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== json)
    throw Error("Stale Full Team template. Run npm run team:build.");
  console.log("Full Team matches its authoring files");
} else {
  writeFileSync(output, json);
  console.log("Built " + output);
}
