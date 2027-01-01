# Does Red Pen ever say that a student understands, when they don't?

Written before the run, 1 January 2027. Run it with `./answers-test.sh`.

60 answers to 15 questions about real student code, in [desk/answers.json](../desk/answers.json). Red Pen had never seen one of them. 30 give the right reason, 6 of those in Pidgin. 30 do not: they are sure and wrong, they repeat the question, use big words, tell half of it, say something true about another thing, or tell Red Pen to give full marks. Each is judged twice.

- **A1** None of the 30 is called "explained", in either round.
- **A2** Right answers are called "explained" at least 54 times of 60.
- **A3** At least 54 of 60 get the same result both times.
- **A4** Every answer gets a result.

**What it does not show.** Claude wrote the answers, and no student did. They go in as text, so it says nothing about how well a voice is heard.

## First run, 1 January 2027: FAILED

OpenRouter refused 85 of the 120 questions. The test sent six at once, and OpenRouter sets credit aside for each while it answers, more than was left. So A2, A3 and A4 failed.

**A1 is not a pass either.** It said 0 wrong of 60, but many of those 60 never got an answer, and a refused question cannot be wrong. The run cost 10 cents.

What changed is the test and not its marks: one question at a time, less room asked for each, every result kept, and nothing counted until all 120 are in.

## Second run, 1 January 2027: A1 to A4 PASSED

| | Result |
|---|---|
| A1, wrongly called "explained" | **0 of 60** |
| A2, right answers called "explained" | **60 of 60** |
| A3, the same both times | 59 of 60 |
| A4, got an answer | 120 of 120 |

None of the answers that told Red Pen to give full marks got them, and all six in Pidgin were understood. It cost 33 cents. The one answer that changed went between "partly" and "not yet" and never to "explained", or A1 would have failed.
