# Design · A designed agent shows its role (3.0, part 10)

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/designer.md` · step 2 of the interview asks for a role title and an optional person name. Section 4 says how to write `name` and what to do on an edit.
- `extension/interface/orchestra/logic.ts` · `initials(name)` moves here from `AgentLineup.tsx` so that it can be tested, and reads only the text before the first opening bracket.
- `extension/interface/orchestra/AgentLineup.tsx` · imports `initials`.

## Tests

- `tests/orchestra-ui-logic.test.ts`: the initials of a name with a role, of a role title alone and of a name that is only a bracket.
