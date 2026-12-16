# Spec · A designed agent shows its role (3.0, part 10)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

The tenth part of Orchestra 3.0, after [its ninth part](../053-save-in-thread/spec.md). It is part of release 3.0.0.

## Why

The Orchestra menu shows each agent's name beside its model. The Full Team shows a role with every agent, such as "Maya (Requirements Analyst)". An orchestration made with `/add-orch` showed the person's name alone, so "Moudy" who plans and "Moudy" who fixes looked the same. The designer's instructions asked for a role and a person name and did not say how to write them. The owner, on 2026-12-16: "it create the orch each one its name only show but its role not show … i need alwasy to be like the fullTEam one each agent has its role also".

## User stories

- **US1** · As the owner, every agent of an orchestration I design shows its role in the Orchestra menu, as the Full Team's agents do.

## Acceptance

1. The designer's instructions tell the thread agent to write every agent's `name` as `<person name> (<role title>)`, or as the role title alone when the agent has no person name, and never as a person name alone.
2. On an edit the designer adds the role title to every name that lacks one and says so in its proposal.
3. The round badge beside an agent shows the initials of the person name, not the opening bracket of the role: "Moudy (SWE, Planner)" shows "M".

## Limits

- The rule is an instruction to the thread's agent. `orchestra-lib check` does not refuse a name without a role, because the starter's own names are role titles alone and a name's meaning cannot be checked.
- An orchestration saved before this part keeps its names until it is edited with `/edit-orch`.
- A nickname set in the Orchestra window is still shown before the name, so a named agent that also gets a nickname reads "Nickname (Person (Role))".

## Out of scope

- A separate field for the person name in the orchestration document.
