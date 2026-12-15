import { join } from "node:path";
import type { LibrarySnapshot } from "../../application/library-snapshot.ts";
import { snapshotOf } from "../../application/library-snapshot.ts";
import type { LibraryIndex } from "../../application/library.ts";
import { librarySnapshotSchema } from "../contracts/library.ts";
import { unlinkedPath, type FileIo } from "./io.ts";

export const interfaceMarker = "orchestra-interface.json";

function target(folder: string) {
  return join(folder, "orchestra", "library.json");
}

function checked(snapshot: LibrarySnapshot) {
  const result = librarySnapshotSchema.safeParse(snapshot);
  if (!result.success)
    throw new Error("The snapshot does not match its own schema: " + result.error.message);
  return JSON.stringify(snapshot) + "\n";
}

export async function publishSnapshot(
  index: LibraryIndex,
  folders: readonly string[],
  io: FileIo,
  generatedAt: string,
): Promise<readonly string[]> {
  const text = checked(snapshotOf(index, generatedAt));
  const written: string[] = [];
  for (const folder of folders) {
    if (!io.exists(join(folder, interfaceMarker))) continue;
    const file = unlinkedPath(folder, target(folder), io);
    await io.writeAtomic(file, text);
    written.push(file);
  }
  return written;
}
