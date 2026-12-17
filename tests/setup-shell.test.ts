import assert from "node:assert/strict";
import test from "node:test";
import {
  gitShellFolder,
  hasFolder,
  shellOnPath,
  withFolder,
  withoutFolder,
} from "../scripts/setup-shell.ts";

const git = "C:\\Program Files\\Git";
const bin = git + "\\bin";
const exists = (path: string) => path === bin + "\\sh.exe";

test("Git's bin folder is found from git.exe in cmd or in mingw64", () => {
  assert.equal(gitShellFolder(git + "\\cmd\\git.exe", exists), bin);
  assert.equal(gitShellFolder(git + "\\mingw64\\bin\\git.exe", exists), bin);
  assert.equal(gitShellFolder(undefined, exists), undefined);
  assert.equal(gitShellFolder("C:\\Other\\cmd\\git.exe", exists), undefined);
});

test("sh counts as found only in a folder of the saved PATH", () => {
  assert.equal(shellOnPath("C:\\Windows;" + git + "\\cmd", exists), false);
  assert.equal(shellOnPath("C:\\Windows;" + bin + ";", exists), true);
});

test("the folder is appended once, compared without case or a trailing slash", () => {
  const path = "%USERPROFILE%\\bin;C:\\Windows;";
  assert.equal(withFolder(path, bin), "%USERPROFILE%\\bin;C:\\Windows;" + bin);
  assert.equal(withFolder(path + bin.toLowerCase() + "\\", bin), path + bin.toLowerCase() + "\\");
  assert.equal(withFolder("", bin), bin);
  assert.equal(hasFolder("a;" + bin + "\\;b", bin), true);
});

test("removing the folder keeps every other entry as written", () => {
  assert.equal(
    withoutFolder("%USERPROFILE%\\bin;" + bin + ";C:\\Windows", bin),
    "%USERPROFILE%\\bin;C:\\Windows",
  );
  assert.equal(withoutFolder(bin, bin), "");
});
