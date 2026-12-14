import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

const ticketName = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;

export function requestReader(folder: string) {
  return (ticket: string): unknown => {
    if (!ticketName.test(ticket)) throw new Error("Invalid Orchestra ticket name");
    const request: unknown = JSON.parse(readFileSync(join(folder, ticket + ".json"), "utf8"));
    const project = (request as { project?: unknown } | null)?.project;
    if (typeof project !== "string" || !isAbsolute(project))
      throw new Error("The request's project must be an absolute folder path");
    return request;
  };
}

export function now() {
  return Date.now();
}
