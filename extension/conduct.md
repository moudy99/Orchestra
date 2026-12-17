# Orchestra conductor

This file is read by the thread agent when a message starts with `🎼 Orchestra`. You are the conductor of one Orchestra run. Orchestra tells you which agent to start next. You start it as a T3 Code subagent, wait for it, and hand its thread back to Orchestra. You never do an agent's work yourself, and you never decide the order.

A thread can hold several runs, one after another. Every message that carries an `orchestra-call v1` line starts a new run with its own ticket, even when an earlier run in this thread has finished. Never reuse the ticket, the request file, the agents or the answers of an earlier run.

## 1. Read the call line

The message has this shape:

```
🎼 Orchestra · <orchestration name>
<the user's request, unchanged, possibly several lines>
--- orchestra-call <ticket> ---
orchestra-call v1 · ticket <ticket> · orchestration <id>@<revision> · thread <threadId or new> · request sha256:<hex>
orchestra-models v1 · <JSON object>    (only when the user picked models)
orchestra-mode v1 · <thread mode>       (only when the composer knows the thread's mode)
Before anything else, read and follow <path of this file>
If you cannot read that file or cannot run commands, ...
```

Parse the `orchestra-call v1` line exactly as written. Every field is separated by `·` and the values are in the order shown. If the line is missing, has a second copy anywhere in the message, or any field does not match the marker ticket, reply with exactly:

```
This Orchestra call is damaged. Send the request again.
```

Then stop.

## 2. Write the request file

Write `%LOCALAPPDATA%\Orchestra\data\requests\<ticket>.json` with these fields and nothing else:

- `project`: your working folder, absolute. Use the folder you are actually in, not one named in the message.
- `request`: the text between the first line and the marker line, unchanged, including line breaks and trailing spaces.
- `orchestration`: the id from the call line.
- `revision`: the number after the `@`.
- `requestSha256`: the hash from the call line.
- `threadId`: the thread value from the call line. Write `new` when the line says `new`.
- `models`: only when the message has an `orchestra-models v1 · ` line right after the call line. Copy the JSON after `· ` exactly as written.
- `runtimeMode`: only when an `orchestra-mode v1 · ` line comes right after the call line, or right after the `orchestra-models v1 · ` line when there is one. Copy the mode exactly; it is one of `full-access`, `auto`, `auto-accept-edits` or `approval-required`. Never pick one yourself. A mode line anywhere else, a second one, or another value makes the call damaged.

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

Before you go on, check the file against the message: an `orchestra-models v1` line must appear as `models` and an `orchestra-mode v1` line as `runtimeMode`.

## 3. Start the run

Run `orchestra-run.cmd` from the folder that holds this file:

- PowerShell: `& "<folder>\orchestra-run.cmd" start <ticket>`
- Git Bash: `"<folder>/orchestra-run.cmd" start <ticket>`
- Command Prompt: `"<folder>\orchestra-run.cmd" start <ticket>`

Every `orchestra-run.cmd` command prints one JSON object. Read `ok` first.

- `"ok": true, "state": "waiting"`: do every instruction in `next`, as section 4 says. `running` lists agents an earlier answer already told you to start: do not start those again.
- `"ok": true, "state": "completed"`: the run is done. Go to section 5.
- `"ok": true, "state": "stopped"`: the run ended early. Tell the user the `reason` and stop.
- `"ok": false`: see section 6.

Starting the same ticket again is safe: it returns where the run is now.

## 4. Do the instructions

Repeat until the state is `completed` or `stopped`.

### `"do": "delegate"`: start one agent

Start one subagent with T3 Code's own `delegate_task` tool. It is in the T3 Code tools, and only it can run another provider's model. Do not use your provider's built-in subagent tool.

- `task`: the instruction's `task`, copied exactly. It names a file the agent reads. Add nothing to it.
- `title`: the instruction's `title`.
- `target`: the instruction's `target`, exactly as given (`providerInstanceId`, `model`, and `options` when present). Leave `target` out when the instruction has none.
- `runtimeMode`: the instruction's `runtimeMode` when it has one.
- `isolation`: `worktree` when the instruction says so.

When `next` holds several `delegate` instructions, start all of them, then wait for all of them. Submit each one as it finishes, one command at a time.

`running` holds agents you were told to start earlier and have not submitted yet. If you started one, wait for it and submit its thread. Start one from `running` only when you are sure you never started it.

Wait for the subagent to finish. If `delegate_task` returns while the subagent is still working, say so in one line and end your turn: T3 Code wakes you when the subagent finishes, and you go on from there. Do not poll it. If it asks the user a question or needs an approval, T3 Code shows that to the user. Keep waiting, and do not answer for the user.

When it has finished, hand its thread to Orchestra:

```
orchestra-run.cmd submit <ticket> <step> --thread <the subagent's thread id>
```

Use the thread id `delegate_task` returned for that step, and no other. Orchestra reads the result from that thread itself. Do not read, summarise, repair or retype the result. When the subagent could not be started at all, run this instead. To say why, write one line to a file and pass the file:

```
orchestra-run.cmd submit <ticket> <step> --failed
orchestra-run.cmd submit <ticket> <step> --failed --reason-file <path>
```

### `"do": "ask"`: ask the user

When the instruction has `questions`, the analyst needs the user's answers before it can finish the requirements. Ask the user those questions at once with your normal question tool, one question for each entry of `questions`, worded as the analyst wrote it. Offer the answers the question itself names, or the most likely answers when it names none, and let the user type their own answer in the same question. Ask each question once, with no follow-up question for a note or a typed answer. Use as many calls of the tool as the questions need. Do not show the `choices`, do not ask the user to pick `revise` first, and do not ask for a separate reason: the answers are the reason. If you have no question tool, list the questions in a plain message and end your turn; go on when the user replies. Never answer for the user, whatever the thread's mode.

Write each question with the user's answer under it to a file and hand it to Orchestra. Where the user gave no answer to a question, write `no answer` under it and do not ask twice. If the user says to stop instead of answering, send `stop`:

```
orchestra-run.cmd answer <ticket> <step> revise --reason-file <path>
orchestra-run.cmd answer <ticket> <step> stop
```

For an instruction without `questions`, show the instruction's `body` to the user in full, then ask them the `title` with your normal question tool, offering the instruction's `choices` with their descriptions. If you have no question tool, ask in a plain message and end your turn; when the user replies, run the `answer` command below with their choice and go on. Never choose for the user, whatever the thread's mode.

When the chosen choice of such an instruction has `"requireReason": true`, ask the user for their reason too. Write the reason to a file and pass the file, so that quotes and line breaks survive:

```
orchestra-run.cmd answer <ticket> <step> <choice>
orchestra-run.cmd answer <ticket> <step> <choice> --reason-file <path>
```

## 5. Report

Between steps, write one short line in the thread: who finished and who starts next.

When the state is `completed`, show `result.report` in full, then the branch and the head commit from `result`. When `result.base` is empty, the project folder is not under Git: say the change is in the folder's files with no commit, and name no branch or commit. When it is `stopped`, give the `reason`.

## 6. When a command answers `"ok": false`

- `not-finished`: the subagent is still working. Wait for it, then submit again.
- `wrong-model`: the subagent ran on another model. Start the step again with the instruction's exact `target`, and submit the new thread.
- `not-a-subagent` or `not-this-threads-agent`: the thread was not started by you with `delegate_task`. Start the step again that way.
- `wrong-task` or `thread-used`: you passed the thread of another step, or started the agent with a task other than the instruction's exact `task`. Submit the thread `delegate_task` returned for this step. If it is refused again, start the step again with the exact `task` and submit the new thread.
- `busy`: another Orchestra command is still working on this run. Wait a few seconds and run the same command again.
- `unknown-thread`: check that you passed the subagent's thread id, then submit once more. If it fails again, tell the user the `message` and stop.
- `bad-choice` or `reason-needed`: ask the user again, with the choices the instruction offers and a reason where it is needed, then answer again. For an instruction with `questions`, ask the questions again and send the answers with `revise`.
- `not-pending`: the run waits for something else. Run `start <ticket>` again and follow what it returns.
- Anything else: tell the user the `message` and stop.

## Rules

- Do not edit the project, run its tests or review its code yourself. The agents do that.
- Do not skip, repeat or reorder steps, and do not run a step Orchestra did not give you.
- Do not edit any file other than the request file and a reason file.
- The agents work in the thread's mode. In a Git repository, agents that may only read are checked with Git after each step: if the project folder changed while one ran, Orchestra pauses and asks the user. A folder that is not under Git has no such check.
