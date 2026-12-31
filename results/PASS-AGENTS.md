# Can three agents use one memory at the same time?

Written before the run, 31 December 2026.

Until today the tester shared what it found only when a project was finished. Now it shares each break when it is filmed, and the planner compares that break with the class while the tester films the next one. The listener shares what a student could not explain as soon as they have answered.

This test runs the three at once, with the real lab, the real Pinecone and the real Deepgram. The tester does the clicks of 3 known problems again and writes each one. The listener hears 3 questions, read by a computer voice, and writes them. The planner searches all the time. It uses a slice of its own in the same index, so the class's memory is not touched. No AI model is asked.

- **A1** While the tester works, the listener finishes at least 3 jobs and the planner makes at least 10 searches.
- **A2** All 6 things that the tester and the listener wrote are in Pinecone afterwards. None is lost.
- **A3** The planner finds a break that the tester has just written, before the tester is done.

If one fails, the README does not say that they work at the same time. Run it with `./agents-test.sh`.

## Result, 31 December 2026: all three passed

- **A1** Pass. The tester worked for 121 seconds. In that time the listener finished 6 jobs, and the planner made 333 searches.
- **A2** Pass. 6 of 6.
- **A3** Pass. The planner found the tester's first break 0.3 seconds after it was written, 108 seconds before the tester was done.

Then the planner compared all 31 open problems in the class. Pinecone always names a closest problem, even when nothing is close, and about half of them were too weak to show a teacher. So the page shows one only if each problem is the closest to the other, or if both were given the same mistake.

The test's own slice could not be removed: the connector answers 403 to that. Nothing reads it.

What this can't show: the listener's words are read by a computer voice here, because no student has answered yet.
