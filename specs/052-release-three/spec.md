# Spec · Release Orchestra 3.0.0

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The release of Orchestra 3.0, after [its eighth part](../051-designer-and-next-run/spec.md). Documentation and version only.

## Why

3.0 changes where a run lives. In 2.0 a run was a T3 Labs workflow beside the thread. Since 3.0 the thread conducts the run and every agent is a T3 Code subagent, so T3 Code shows the work, the questions and the approvals itself. Both READMEs still described 2.0. On 2026-12-16 the owner authorized the release: "go ahead and publish all".

## User stories

- **US1** · As someone installing from npm, the README I read describes what 3.0 does and what it does not do yet.
- **US2** · As the owner, `npx @moudy99/orchestra@latest` installs 3.0.0.

## Acceptance

1. `README.md` and `extension/npm/README.md` describe 3.0: the thread conducts the run, questions are asked directly with no approval when nothing is open, a folder without Git works, the next run starts in the same thread, the menu and the Runs tab, the designer commands in the slash menu, and the upgrade from 2.0.
2. Both READMEs name what is not verified and what is limited: no Full Team run and no Codex agent was observed on 3.0, an interrupted run keeps its thread busy, and a provider that is not licensed fails its agent.
3. `AGENTS.md` says how a run works since 3.0 and where the conductor's code is.
4. The package version is `3.0.0`.
5. The GitHub release `v3.0.0` is published from `main`, the publish workflow puts `3.0.0` on npm, and `latest` points at it.

## Limits

- The release is unqualified in the sense of [release qualification](../../docs/RELEASE_QUALIFICATION.md): it makes no support claim.

## Out of scope

- A stop command for an interrupted run.
- Removing the 1.x `orchestra-full-team` workflow.
