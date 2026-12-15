import { readFileSync, writeFileSync } from "node:fs";
import { migrateStarter } from "../src/adapters/migrate-team.ts";
import { portableJSON } from "./compile-team.ts";

const output = "templates/full-team.json";
const json = portableJSON("templates/full-team");
const starter = "templates/full-team.v2.json";
const document = JSON.stringify(migrateStarter("templates/full-team"), null, 2) + "\n";

if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== json)
    throw Error("Stale Full Team template. Run npm run team:build.");
  if (readFileSync(starter, "utf8") !== document)
    throw Error("Stale version 2 Full Team document. Run npm run team:build.");
  console.log("Full Team matches its authoring files");
} else {
  writeFileSync(output, json);
  writeFileSync(starter, document);
  console.log("Built " + output + " and " + starter);
}
