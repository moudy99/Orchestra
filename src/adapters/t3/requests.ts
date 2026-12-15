import { lstatSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { unlinkedPath } from "../library/io.ts";
import { nodeFileIo } from "../library/node-io.ts";

export const ticketName = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;

export function requestReader(folder: string) {
  return (ticket: string): unknown => {
    if (!ticketName.test(ticket)) throw new Error("Invalid Orchestra ticket name");
    const path = unlinkedPath(folder, join(folder, ticket + ".json"), nodeFileIo);
    const found = lstatSync(path, { throwIfNoEntry: false });
    if (found && !found.isFile()) throw new Error("The request is not a regular file: " + path);
    if (found && found.size > 128 * 1024)
      throw new Error("The request is larger than 128 KiB: " + path);
    const request: unknown = JSON.parse(readFileSync(path, "utf8"));
    const project = (request as { project?: unknown } | null)?.project;
    if (typeof project !== "string" || !isAbsolute(project))
      throw new Error("The request's project must be an absolute folder path");
    return request;
  };
}

export function now() {
  return Date.now();
}
