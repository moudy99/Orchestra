# Setup and how to use

<a href="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@1da7f26a8d2a10714a9de322f1c14b590b78d917/docs/assets/orchestra-tour.mp4"><img src="assets/orchestra-tour.png" alt="Play the 70-second tour of an Orchestra run" width="100%"></a>

## Set it up

1. Make sure you have Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) (opened at least once) and Git for Windows.
2. Run the installer. The first install sets up the Orchestra button in about a minute: it copies most files from your T3 Code and downloads about 6 MB, checking every file. If no ready-made button matches your T3 Code version, it builds one on your machine instead, which takes about ten minutes with a progress line:

   ```sh
   npx @moudy99/orchestra@latest
   ```

3. In T3 Code press **Alt** to show the menu bar, open **View → Use Custom Frontend**, paste the folder the installer printed and pick **Trust and Use**.
4. If the installer added Git to your PATH, restart T3 Code.

The Orchestra button now sits in the composer, next to the model picker.

### After a T3 update

T3 remembers the folder you trusted. Keep using it after a desktop update. The folder name and the frontend source version can differ from the installed desktop. Orchestra reuses the selected button when it points to the installed Orchestra version. From 3.5.3 an Orchestra upgrade also keeps the button, with no rebuild, unless the new version changes the button itself.

If something stops working, run `npx @moudy99/orchestra doctor`. Restart T3 if its desktop and running server differ. The installer checks that `t3 thread show` offers JSON and message history. A team run also needs T3 subagents and a model that can use tools. If **Selected button** and **Registered** show different Orchestra versions, run setup, press **Alt** and choose the printed folder in **View → Use Custom Frontend**.

To request a fresh build, run `npx @moudy99/orchestra build-interface`. It tries the desktop's source tag first. If that fails it tries a tested frontend source and reports the fallback. Changes to T3's underlying protocol can still break compatibility. Press **Alt**, then **View → Restore Bundled Frontend** returns to T3's built-in interface.

### Uninstall

First press **Alt** in T3 Code and choose **View → Restore Bundled Frontend**. Then run `npx @moudy99/orchestra uninstall`. If T3 still shows the Orchestra button, uninstall stops without removing anything, so T3 never points at a deleted folder.

## Run your first change

<img src="assets/guide-menu.png" alt="The Orchestra menu with Full Team selected and a model next to each of its nine agents" width="340" align="right">

1. **Turn it on and pick a team.** Click the Orchestra button in the composer and switch it on. Dev Squad is picked by default: Walter plans, you approve his plan, Jesse builds it and Gus reviews it. Full Team, with nine agents, is one click away. You can change any agent's model and effort from the same menu. The composer's model leads the run.
2. **Send one task.** Write it like any other message. In a Git repo the team works on an `orchestra/…` branch and is told never to push, so commit or stash your own changes first.
3. **Answer a few questions.** The analyst asks only about what's unclear. Pick an option or write your own answer.
4. **Let the team work.** Each agent finishes its part and passes the turn on. The thread and the menu show who's working.
5. **Look back any time.** Every run stays under **Open Orchestra → Runs**, with what each agent was asked and what it returned.

<br clear="right">

## Continue an interrupted run

Stop the T3 turn when you need a break. After the thread and its children go idle for about 20 seconds, the menu shows **Paused**. Leave Orchestra on and send a message in the same thread to continue. You can also send it before the label changes. If a question is still open, answer it there.

The team keeps the original request, answers, model choices and completed steps. The analyst's code notes travel with the requirements so the planner can check specific files. A retry on the same Git commit keeps completed tests from that round. A changed commit gets fresh review and tests.

Use a different thread for unrelated work or switch Orchestra off for chat. An explicit **Stop** answer or `orchestra-run stop TICKET` ends the run permanently. If the conductor cannot identify a child that might have written files, it waits for reconciliation. Check the child card and the branch before retrying.

|                                                   Send one task                                                    |                                                   Answer the questions                                                    |
| :----------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: |
|      <img src="assets/guide-send.png" alt="A task typed in the composer with Dev Team selected" width="420">       | <img src="assets/guide-questions.png" alt="The analyst asks which date format to accept, with three options" width="420"> |
|                                               **Watch the handoffs**                                               |                                                   **Check the history**                                                   |
| <img src="assets/guide-handoff.png" alt="Megan finishes the implementation and Kelsey starts testing" width="420"> |             <img src="assets/guide-history.png" alt="The Runs screen listing each step of a run" width="420">             |

## Make your own team

Open a team under **Open Orchestra → Definitions** to see its steps as a flowchart. Type `/add-orch` in the composer to design a new one, or `/edit-orch` to change one.

Not sure what to write? **Open Orchestra → How to add** walks you through both, with an example team you can copy and edit.

<img src="assets/guide-teams.png" alt="The Definitions tab with Full Team and Bug Squad" width="640">
