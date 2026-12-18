# Design · A sent call shows only the team and the request

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- `extension/interface/orchestra/logic.ts` · `quietCall` accepts a message only when `parseCall` accepts it, including the request's hash, and every line after the call line is one Orchestra writes: a models line whose JSON holds only plain identifiers, a mode line, the line naming this install's `conduct.md` (any version folder) and the closing line. Anything else is shown in full, so no other message can hide text from the owner while the model reads it.
- `extension/interface/orchestra/OrchestraCallMessage.tsx` · renders the logo and the name, then the request through T3's own markdown, or the text unchanged when it is not a call.
- `extension/interface/patches.mjs` · P15 and P15a wrap the markdown in T3's `UserMessageBody` with `OrchestraCallMessage`, and P15b imports it under T3's `ChatMarkdown` import, so a folder patched by 3.3.1 is patched again without a second import.
- `tests/orchestra-before-send.test.ts` · `quietCall` on a built call, an older version's call, another `conduct.md`, an added line, a model name with words in it, a changed request and plain text.
- `scripts/payload-sources.ts` · version 3.3.2, and the new file in the payload.
