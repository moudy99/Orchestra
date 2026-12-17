# Spec · A run that ends when its thread stops

[Spec](spec.md) · [Design](plan.md) · [Tasks](tasks.md) · [Evidence](progress.md)

After [the Orchestra logo](../058-orchestra-logo/spec.md), released in 3.2.0. Released as 3.2.1 together with the menu, the off state and the installer's logo the owner asked for in the same session.

## Why

The owner, on 2026-12-17: "if i run the orch in the thread and i puse the calll then stop the orch it still show the green flag that this orc run and mark the agent that was run and interubpted as working also". Only `orchestra-run` ends a run, and nothing told it the thread had stopped. A Stop run button was built first. The owner then said "the button of stop runner of orch no need remove it", and reported the same stuck run again in this thread. So the run now ends by itself.

In the same session the owner asked for:

- "the text of the opencode/deepseek-v4.1-flash-free here over flow its card": the model name in the Runs tab's team card.
- "refactor the dialago ( as thiis not good ) refactor it from schreatch": the Orchestra menu.
- "if the orch is off the the icon of it will be black and white only lighted if it enabled ... also add (off) beside the button".
- "update the install shell add our logo ( IN BIG LOGO ) + make the install shell more creative and fantastic not traditional shell".
- "when i use the add-orch and ask to create agent with glm return that glm not in the orchastraction list ( while it in list here when i select ) it should not have list it should see same list as the t3 see". The designer's call listed only the first 40 ready models.
- "after i comfim the orch it still show to me input of save it ? yes or no it should save direct".

## User stories

- **US1** · As a user who stops a thread, I see its Orchestra run as stopped, with no agent shown as working.
- **US2** · As a user, I read the Orchestra menu at a glance and see whether Orchestra is on.
- **US3** · As a user installing Orchestra, I see its logo and a setup that feels like Orchestra.

## Acceptance

1. `orchestra-run stop TICKET` ends a run that is running or waiting. Its view says "Stopped by the user", every agent step it showed as running shows as stopped, and the run list names no one working. It refuses a run that already ended, and later `submit` and `start` commands do not resume it.
2. While a thread is open, a run that is running ends within about 20 seconds once the thread has no turn, no subagent and no background task. A waiting run is left alone, because it waits for the user.
3. A long model name in a team card is cut short and the agent's name keeps its room.
4. The menu is one panel with lines between its parts: the switch with the logo, the thread's run as one row that opens the Runs tab, the orchestration, its steps and its team at fixed heights, and a link to the window.
5. When Orchestra is off, its logo in the composer button and the menu is grey and faded, and the button reads "Orchestra (off)". When it is on, the button is tinted and ringed in the theme's primary colour and its label is bold, so it cannot be missed.
6. In a terminal, the installer draws the logo from the same shapes as the app's logo and a coloured ORCHESTRA wordmark, and animates them when it may ask questions. It falls back to 256 colours, to plain blocks without the staff, and to one plain line when its output is not a terminal. The steps' spinner is a coloured note.
7. `/add-orch` and `/edit-orch` offer every ready model T3 Code offers, the same list as the model picker, up to 500.
8. The designer asks the user to confirm a design once. When the user has already said they want it created or saved, it saves without asking again.
9. Each agent's model picker, in the menu and in the Orchestrations tab, is T3 Code's own composer model picker: the models with the reasoning column on its left, and the effort shown on its button. The choice is kept with the agent's model, sent in the models line, and reaches the agent's subagent.
10. The on and off switch sits at the bottom left of the menu. Turning Orchestra on makes the logo bounce and three notes rise from it, in the menu and in the composer button, and pointing at the button while Orchestra is on plays them again, unless the system asks for reduced motion. The logo's colour fades in.
11. Choosing an orchestration in the menu turns Orchestra on in that thread.
12. A new, duplicated, renamed or restored orchestration's name is 1 to 50 characters. Names already saved, up to 200, still load and can still be edited.
13. Every call tells the composer's model that, if it cannot read the conductor file or run commands, it must not do the request itself and must say that it cannot conduct Orchestra runs.
14. The Orchestra button opens the menu as a dialog in the middle of the screen.
15. In the thread that conducts a run, every agent the conductor starts has a divider above its card: the Orchestra logo, the agent's initials and its title, such as "Mina (Team Lead) · plan". A subagent counts as an Orchestra agent when its task names an Orchestra run file, or when the thread has an Orchestra run, because T3 drops a finished subagent's task text.

## Out of scope

- A run whose thread is never opened again stays as it is until `orchestra-run stop` or the next look at that thread.
- A Stop button. The owner asked to remove it.
