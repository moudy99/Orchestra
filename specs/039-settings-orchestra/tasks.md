# Tasks · Settings → Orchestra

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

- [x] T001 Read phase 6 of the 2.0 plan and find the T3 call that sets a new draft's prompt: `useComposerDraftStore.getState().setPrompt(ref, text)`.
- [x] T002 The pure rules: `visibleOrchestrations`, `defaultStatus`, `routeRows`, `limitsRows`, `historyOf`, `editCommand`, with tests.
- [x] T003 The page and its two sections, using `SettingsPageContainer`, `SettingsSection`, `SettingsRow` and `SettingsGroup`.
- [x] T004 The orchestration card, the details view (route and limits so far), the route view and the history list.
- [x] T005 Patch rows P9, P10 and P11: the search path, the sidebar icon and the route file.
- [ ] T006 Record what the owner must run on Windows, and the result.
- [x] T007 The **Create with /add-orch** header action: `useDesignerDraft` opens a draft in the most recent project with the command in its composer, and copies the command when there is no project to open.
- [x] T008 The details tabs: route, limits and history in one strip. A revisions tab is not possible from the published snapshot, which carries only the current revision; the details show the revision and its update time instead.
