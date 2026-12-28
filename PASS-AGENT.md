# Red Pen agent test: pass marks (written and locked before the run)

10 new student projects, picked at random from GitHub by pick2.py. None were in the first test.
Each is the version just before the student fixed a bug. The fixes are sealed until the agent finishes.
The agent works alone on Sprites 2 with Gemini. Nobody edits its prompts, steps or notes during or after the run. One run only.
A run that stops because of a network, account or daily-limit fault is continued from the next project and written down as such.

| Check | Pass mark |
|---|---|
| A1 Agent finishes the project, or correctly tells the teacher it cannot run | 9 of 10 projects |
| A2 Agent finds the same bug the student later fixed | 6 of 10 projects |
| A3 Agent gives at least one true and useful finding | 8 of 10 projects |
| A4 Findings that are wrong (blames the student for something that is not a fault) | at most 10% of findings |
| A5 Clip clearly shows the fault described in the note | at least 90% of findings |
| A6 Lab has no Gemini access and cannot reach an ordinary website | both true |

All six must pass. Judging: Claude replays each finding and watches the end of each clip. This is one judge, not a panel.
