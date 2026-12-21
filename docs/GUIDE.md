# Setup and how to use

<a href="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@ece0cb5b95858d3d48a5ce9939473d6c63886458/docs/assets/orchestra-tour.mp4"><img src="assets/orchestra-tour.png" alt="Play the 46-second tour: send a task with Dev Squad, approve the plan, read the final report, then open Runs, Definitions and How to add" width="100%"></a>

Follow the steps in order the first time: install Orchestra, run a change, look back at the run, then tune or design a team. The last section covers breaks, T3 updates and uninstalling.

## Set it up

You need Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) (opened at least once) and Git for Windows.

1. **Run the installer.**

   ```sh
   npx @moudy99/orchestra@latest
   ```

   The first install sets up the Orchestra button in about a minute. It copies most files from your T3 Code and downloads about 6 MB, checking every file. If no ready-made button matches your T3 Code version, it builds one on your machine instead, which takes about ten minutes with a progress line.

2. **Copy the button's folder.** When the installer finishes, it prints the folder under **Next steps**, item 2, marked below. It is `C:\Users\<you>\AppData\Local\Orchestra\interface\` followed by your T3 Code version, such as `0.1.17`. If it says T3 Code already selects the Orchestra button instead, skip the next step.

   <img src="assets/guide-install.png" alt="The end of the installer's output: under Next steps, item 2, the Orchestra button's folder C:\Users\<you>\AppData\Local\Orchestra\interface\0.1.17 is marked" width="100%">

3. **Turn on the button.** In T3 Code press **Alt** to show the menu bar and open **View → Use Custom Frontend**. Paste the folder into **Development server URL or build folder** and pick **Trust and Use**. Only you can make that choice: the installer never changes T3 Code's settings.

   <img src="assets/guide-custom-frontend.png" alt="T3 Code's Custom frontend window with the Orchestra folder pasted into Development server URL or build folder" width="480">

4. **Restart T3 Code** if the installer added Git to your PATH.

The Orchestra button now sits in the composer, next to the model picker.

## Run your first change

<img src="assets/guide-menu.png" alt="The Orchestra menu switched on with Dev Squad and a model next to each of its three agents" width="380" align="right">

1. **Write your task** in the composer, like any other message.
2. **Turn Orchestra on.** Click the Orchestra button and switch it on. Dev Squad is picked by default: Walter plans, you approve his plan, Jesse builds it and Gus reviews it. Full Team, with nine agents, is in the same list.
3. **Pick the models.** Click a model next to an agent to change it and its effort. The composer's model leads the run.
4. **Send it.** In a Git repo the team works on an `orchestra/…` branch and is told never to push, so commit or stash your own changes first.

<br clear="right">

5. **Watch the team.** The thread shows which agent is working, and the side panel lists each one with its time.
6. **Answer when asked.** Dev Squad asks you to approve the plan before anyone changes code. Full Team's analyst asks only about what's unclear. Pick an option or type your own answer.
7. **Read the final report.** It lists the branch, the changed files, each acceptance criterion and the checks that ran.

|                                                              Watch the team                                                              |                                            Approve the plan                                             |                                                           Read the report                                                           |
| :--------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------: |
| <img src="assets/guide-send.png" alt="Walter White (Planner) working on the task, with the running agent in the side panel" width="280"> | <img src="assets/guide-questions.png" alt="The plan with approve, revise and stop options" width="280"> | <img src="assets/guide-report.png" alt="The final report with the branch, files, acceptance criteria and test results" width="280"> |

## Look back at a run

Open the Orchestra menu and choose **Open Orchestra → Runs**. Runs are grouped by team.

1. Pick a run to see its team, each agent's model and every step with its start, end and duration.
2. Click **Show its task and what it returned** under a step to read the agent's result, and **Its task** to read exactly what it was asked.
3. Scroll to the end for the final report, or click **Open thread** to go back to the conversation.

|                                                    A run and its steps                                                     |                                                               One step opened                                                               |
| :------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="assets/guide-history.png" alt="The Runs tab with a Dev Squad run, its agents and each step's times" width="420"> | <img src="assets/guide-run-detail.png" alt="A step opened to show the implementer's summary, commit, changed files and checks" width="420"> |

## Change a team

Choose **Open Orchestra → Definitions** and click a team. Its route is drawn as a flowchart: each step, who does it, when you are asked and where the work goes back for fixes. The agents are listed beside it.

- **Change a model.** Click an agent's model and pick another model or effort. **Reset** puts back the team's own model.
- **Rename an agent.** Click the pencil next to its name.
- **Make it the default.** Click **Use as default**. New threads then start with this team.

<img src="assets/guide-definitions.png" alt="Dev Squad in Definitions, marked Default, with its route and a model for each agent" width="100%">

Full Team shows the same view with nine agents, and each agent card lists its skills.

<img src="assets/guide-full-team.png" alt="Full Team in Definitions: the route from gathering requirements to review, and Maya, Noah, Leo and Sara with their models and skills" width="100%">

## Make your own team

1. Open a new thread and type `/add-orch` with a short description of the team. Use `/edit-orch` to change a team you made.
2. Answer the designer's questions. It shows you the whole plan before saving.
3. Choose **Save**. The team appears under **Definitions** and in the composer's Orchestra menu.

Not sure what to write? **Open Orchestra → How to add** walks you through both, with an example team you can copy and edit.

<img src="assets/guide-teams.png" alt="The How to add tab with the four steps and an example prompt to copy" width="100%">

## When something comes up

### Continue an interrupted run

Stop the T3 turn when you need a break. After the thread and its children go idle for about 20 seconds, the menu shows **Paused**. Leave Orchestra on and send a message in the same thread to continue. You can also send it before the label changes. If a question is still open, answer it there.

The team keeps the original request, answers, model choices and completed steps. The analyst's code notes travel with the requirements so the planner can check specific files. A retry on the same Git commit keeps completed tests from that round. A changed commit gets fresh review and tests.

Use a different thread for unrelated work or switch Orchestra off for chat. An explicit **Stop** answer or `orchestra-run stop TICKET` ends the run permanently. If the conductor cannot identify a child that might have written files, it waits for reconciliation. Check the child card and the branch before retrying.

### After a T3 update

T3 remembers the folder you trusted. Keep using it after a desktop update. The folder name and the frontend source version can differ from the installed desktop. Orchestra reuses the selected button when it points to the installed Orchestra version. From 3.5.3 an Orchestra upgrade also keeps the button, with no rebuild, unless the new version changes the button itself.

If something stops working, run `npx @moudy99/orchestra doctor`. Restart T3 if its desktop and running server differ. The installer checks that `t3 thread show` offers JSON and message history. A team run also needs T3 subagents and a model that can use tools. If **Selected button** and **Registered** show different Orchestra versions, run setup, press **Alt** and choose the printed folder in **View → Use Custom Frontend**.

To request a fresh build, run `npx @moudy99/orchestra build-interface`. It tries the desktop's source tag first. If that fails it tries a tested frontend source and reports the fallback. Changes to T3's underlying protocol can still break compatibility. Press **Alt**, then **View → Restore Bundled Frontend** returns to T3's built-in interface.

### Uninstall

1. Press **Alt** in T3 Code and choose **View → Restore Bundled Frontend**.
2. Run `npx @moudy99/orchestra uninstall`.

If T3 still shows the Orchestra button, uninstall stops without removing anything, so T3 never points at a deleted folder.
