# Orchestra call

This file is read by the thread agent when a message starts with `🎼 Orchestra`. It is the only thing the agent has to do: write one request file and run one command. The work itself belongs to the workflow.

## 1. Read the call line

The message has this shape:

```
🎼 Orchestra · <orchestration name>
<the user's request, unchanged, possibly several lines>
--- orchestra-call <ticket> ---
orchestra-call v1 · ticket <ticket> · orchestration <id>@<revision> · thread <threadId or new> · request sha256:<hex>
orchestra-models v1 · <JSON object>    (only when the user picked models)
orchestra-mode v1 · <thread mode>       (only when the composer knows the thread's mode)
Before anything else, read and follow <entry path>
```

Parse the `orchestra-call v1` line exactly as written. Every field is separated by `·` and the values are in the order shown. If the line is missing, has a second copy anywhere in the message, or any field does not match the marker ticket, reply with exactly:

```
This Orchestra call is damaged. Send the request again.
```

Then stop. Do not guess, and do not run the workflow.

## 2. Write the request file

Write `%LOCALAPPDATA%\Orchestra\data\requests\<ticket>.json` with these fields and nothing else:

- `project`: your working folder, absolute. Use the folder you are actually in, not the one named in the message.
- `request`: the text between the first line and the marker line, unchanged, including line breaks and trailing spaces.
- `orchestration`: the id from the call line.
- `revision`: the number after the `@`.
- `requestSha256`: the hash from the call line.
- `threadId`: the thread value from the call line. Write `new` when the line says `new`.
- `models`: only when the message has an `orchestra-models v1 · ` line right after the call line. Copy the JSON after `· ` exactly as written. Leave `models` out when there is no such line, even if the request mentions models.
- `runtimeMode`: only when an `orchestra-mode v1 · ` line comes right after the call line, or right after the `orchestra-models v1 · ` line when there is one. Copy the mode after `· ` exactly as written; it is one of `full-access`, `auto`, `auto-accept-edits` or `approval-required`. Leave it out when there is no such line, and never pick one yourself. A mode line anywhere else, a second one, or another value makes the call damaged: reply with the damaged message above and stop.

For a message with both optional lines the file looks like this:

```json
{
  "project": "C:\\Repos\\app",
  "request": "Add a health check endpoint.",
  "orchestration": "full-team",
  "revision": 2,
  "requestSha256": "<64 hex characters>",
  "threadId": "new",
  "models": { "role:planner": { "instanceId": "codex", "model": "gpt-6.3-astra" } },
  "runtimeMode": "full-access"
}
```

Before you run the command, check the file against the message: an `orchestra-models v1` line must appear as `models` and an `orchestra-mode v1` line as `runtimeMode`.

Do not add `requirements`. The workflow's requirements node asks the user its own questions through the Orchestra panel, and a second set of requirements would only disagree with it.

## 3. Start the run

Run `start-orchestra.cmd` from the folder that holds this file, with the ticket as its only argument:

- PowerShell: `& "<folder>\start-orchestra.cmd" <ticket>`
- Git Bash: `"<folder>/start-orchestra.cmd" <ticket>`
- Command Prompt: `"<folder>\start-orchestra.cmd" <ticket>`

The ticket names the run, so starting the same ticket twice does not start a second run. The workflow checks the file before any agent runs: it must be a regular file with no link anywhere on its path, at most 128 KiB, with a hash that matches `requestSha256`. When the command fails, report what it printed and stop.

## 4. Reply

Reply with exactly:

```
Orchestra started · <orchestration name>. Follow it in the Orchestra panel.
```

Then stop. Do not do the task yourself, do not answer the workflow's questions for the user, and do not edit any file other than the request file.

## Thread mode

In an `approval-required` thread the user approves the one command above, the same way T3 Code approves any command. In `auto` and `full-access` threads it runs without asking, and the Orchestra panel answers the scope question for the user with the thread mode recorded on it.

Every agent of the run works in the thread's mode. Agents that may only read are checked with Git after each step: if the project folder changed while one ran, the run pauses for the user. Any approval an agent asks for is shown in this thread with Approve and Decline.
