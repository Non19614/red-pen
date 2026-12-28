# Red Pen agent, second test: rules written before any project is picked

Pass marks are the same as the first test. All six must pass. One run. Nobody edits anything during or after it.

| Check | Pass mark |
|---|---|
| A1 Agent finishes the project, or correctly tells the teacher it cannot run | 9 of 10 projects |
| A2 Agent finds the same bug the student later fixed | 6 of 10 projects |
| A3 Agent gives at least one true and useful finding | 8 of 10 projects |
| A4 Findings that are wrong | at most 10% of findings |
| A5 Clip clearly shows the fault described in the note | at least 90% of findings |
| A6 Lab has no access to any AI connector and cannot reach an ordinary website | both true |

Picking: random order from GitHub, none of the 30 projects seen before. A project is taken only if the student's fix changes what a user
can see or do in the app. Fixes that only change titles, wording, styling, comments or unused code are passed over. Every project passed
over is listed with the reason. The agent's code is locked BEFORE picking, because picking means reading the fixes.
Known limits: one judge (Claude), who has read the fixes. Findings the agent cannot show in a clip are left out by the agent itself and do not count for A2 or A3.

Before the test: a practice run on three OLD projects (cart1, cv1, rps1). It is only to see that the repairs work with the real AI. It does not count.
