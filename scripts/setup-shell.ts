import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path/win32";

const recordName = "shell-path.json";

const comparable = (folder: string) =>
  folder
    .trim()
    .replace(/[\\/]+$/, "")
    .toLowerCase();

export function pathFolders(path: string) {
  return path.split(";").filter((folder) => folder.trim() !== "");
}

export function hasFolder(path: string, folder: string) {
  return pathFolders(path).some((entry) => comparable(entry) === comparable(folder));
}

export function withFolder(path: string, folder: string) {
  if (hasFolder(path, folder)) return path;
  return [...pathFolders(path), folder].join(";");
}

export function withoutFolder(path: string, folder: string) {
  return pathFolders(path)
    .filter((entry) => comparable(entry) !== comparable(folder))
    .join(";");
}

export function gitShellFolder(git: string | undefined, exists: (path: string) => boolean) {
  if (!git) return undefined;
  const roots = [dirname(dirname(git)), dirname(dirname(dirname(git)))];
  return roots.map((root) => join(root, "bin")).find((bin) => exists(join(bin, "sh.exe")));
}

function found(command: string) {
  const result = spawnSync("where", [command], { encoding: "utf8", windowsHide: true });
  return result.status === 0 ? result.stdout.split(/\r?\n/)[0]?.trim() || undefined : undefined;
}

const userPath = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
if ($env:ORCHESTRA_PATH_MODE -eq 'saved') {
  [Console]::Out.Write([Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User'))
  exit 0
}
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
if ($null -eq $key) { exit 1 }
$present = $key.GetValueNames() -contains 'Path'
if ($env:ORCHESTRA_PATH_MODE -ne 'write') {
  if ($present) { [Console]::Out.Write([string]$key.GetValue('Path', $null, 'DoNotExpandEnvironmentNames')) }
  exit 0
}
$kind = if ($present) { $key.GetValueKind('Path') } else { 'ExpandString' }
$key.SetValue('Path', [string]$env:ORCHESTRA_PATH_VALUE, $kind)
try {
  Add-Type -Namespace Orchestra -Name Notify -MemberDefinition '[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern System.IntPtr SendMessageTimeout(System.IntPtr hWnd, uint msg, System.UIntPtr wParam, string lParam, uint flags, uint timeout, out System.UIntPtr result);'
  $out = [System.UIntPtr]::Zero
  [void][Orchestra.Notify]::SendMessageTimeout([System.IntPtr]0xffff, 0x1A, [System.UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$out)
} catch {}
exit 0
`;

function powershell(env: Record<string, string>) {
  const result = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-EncodedCommand",
      Buffer.from(userPath, "utf16le").toString("base64"),
    ],
    { encoding: "utf8", windowsHide: true, env: { ...process.env, ...env } },
  );
  return result.status === 0 ? result.stdout : undefined;
}

const readUserPath = () => powershell({ ORCHESTRA_PATH_MODE: "user" });

const writeUserPath = (value: string) =>
  powershell({ ORCHESTRA_PATH_MODE: "write", ORCHESTRA_PATH_VALUE: value }) !== undefined;

export function shellOnPath(path: string, exists: (path: string) => boolean) {
  return pathFolders(path).some((folder) => exists(join(folder.trim(), "sh.exe")));
}

export type ShellState =
  | Readonly<{ kind: "ready" }>
  | Readonly<{ kind: "no-git" }>
  | Readonly<{ kind: "missing"; folder: string }>;

export function shellState(): ShellState {
  if (process.platform !== "win32") return { kind: "ready" };
  const saved = powershell({ ORCHESTRA_PATH_MODE: "saved" });
  if (saved !== undefined && shellOnPath(saved, existsSync)) return { kind: "ready" };
  const folder = gitShellFolder(found("git"), existsSync);
  return folder ? { kind: "missing", folder } : { kind: "no-git" };
}

export function addShellFolder(root: string, folder: string) {
  const current = readUserPath();
  if (current === undefined) return false;
  if (hasFolder(current, folder)) return true;
  if (!writeUserPath(withFolder(current, folder))) return false;
  writeFileSync(join(root, recordName), JSON.stringify({ folder }) + "\n");
  return true;
}

function recordedFolder(record: string) {
  try {
    const { folder } = JSON.parse(readFileSync(record, "utf8")) as { folder?: unknown };
    return typeof folder === "string" ? folder : undefined;
  } catch {
    return undefined;
  }
}

export function removeShellFolder(root: string) {
  const record = join(root, recordName);
  if (!existsSync(record)) return undefined;
  const folder = recordedFolder(record);
  const current = readUserPath();
  if (folder === undefined || current === undefined) return undefined;
  if (hasFolder(current, folder) && !writeUserPath(withoutFolder(current, folder)))
    return undefined;
  rmSync(record, { force: true });
  return folder;
}
