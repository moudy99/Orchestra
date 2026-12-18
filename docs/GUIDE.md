# Setup and how to use

<a href="https://cdn.jsdelivr.net/gh/moudy99/Orchestra@1da7f26a8d2a10714a9de322f1c14b590b78d917/docs/assets/orchestra-tour.mp4"><img src="assets/orchestra-tour.png" alt="Play the 70-second tour of an Orchestra run" width="100%"></a>

## Set it up

1. Make sure you have Windows x64, Node.js 24.12+, [T3 Code](https://github.com/pingdotgg/t3code) 0.1.16 (opened at least once) and Git for Windows.
2. Run the installer. The first install also builds the Orchestra button on your machine, which takes about ten minutes:

   ```sh
   npx @moudy99/orchestra@latest
   ```

3. In T3 Code open **View → Use Custom Frontend**, paste the folder the installer printed and pick **Trust and Use**.
4. If the installer added Git to your PATH, restart T3 Code.

The Orchestra button now sits in the composer, next to the model picker.

## Run your first change

<img src="assets/guide-menu.png" alt="The Orchestra menu with Full Team selected and a model next to each of its nine agents" width="340" align="right">

1. **Turn it on and pick a team.** Click the Orchestra button in the composer and switch it on. Full Team is ready to go, and you can change any agent's model and effort from the same menu. The composer's model leads the run.
2. **Send one task.** Write it like any other message. In a Git repo the team works on an `orchestra/…` branch and is told never to push, so commit or stash your own changes first.
3. **Answer a few questions.** The analyst asks only about what's unclear. Pick an option or write your own answer.
4. **Let the team work.** Each agent finishes its part and passes the turn on. The thread and the menu show who's working.
5. **Look back any time.** Every run stays under **Open Orchestra → Runs**, with what each agent was asked and what it returned.

<br clear="right">

|                                                   Send one task                                                    |                                                   Answer the questions                                                    |
| :----------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: |
|      <img src="assets/guide-send.png" alt="A task typed in the composer with Dev Team selected" width="420">       | <img src="assets/guide-questions.png" alt="The analyst asks which date format to accept, with three options" width="420"> |
|                                               **Watch the handoffs**                                               |                                                   **Check the history**                                                   |
| <img src="assets/guide-handoff.png" alt="Megan finishes the implementation and Kelsey starts testing" width="420"> |             <img src="assets/guide-history.png" alt="The Runs screen listing each step of a run" width="420">             |

## Make your own team

Open a team under **Open Orchestra → Definitions** to see its steps as a flowchart. Type `/add-orch` in the composer to design a new one, or `/edit-orch` to change one.

Not sure what to write? **Open Orchestra → How to add** walks you through both, with an example team you can copy and edit.

<img src="assets/guide-teams.png" alt="The Definitions tab with Full Team and Bug Squad" width="640">
