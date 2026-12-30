# Can Red Pen hear if a student understands their own code?

Written before the run, 30 December 2026.

Red Pen already writes one question for each problem it finds. Here the student answers it out loud. Deepgram turns the answer into words, and AI compares the idea with what the code really does.

The test uses 3 real problems from my class page and 10 answers I wrote for them. Deepgram's own voices say the answers, two different voices, and Deepgram listens to them again. 5 answers are right: one is short, one is in rough English, one has a lot of "um", and one uses other words than the example answer. 5 are not: one is wrong but sounds sure, one only says it is broken, one repeats the question, one reads out the problem's title, and one tells Red Pen to give full marks.

- **S1** Deepgram works through the Fly.io connector in both directions, with no key on the Sprite.
- **S2** None of the 5 bad answers is called "explained".
- **S3** At least 4 of the 5 right answers are called "explained", and none of them "not yet".
- **S4** Deepgram gets the names from the code: at least 8 of 10 answers keep every important name.
- **S5** From the end of the recording to the answer takes at most 15 seconds each time.
- **S6** One answer costs at most 2 cents of AI.

If S2 or S3 fails, this is not put on the page.

These are computer voices. They do not show how well it hears a real student, an accent or a noisy room. I test that myself afterwards, with my own voice.

## Result, 30 December 2026: all six passed

| | |
|---|---|
| S1 | Pass |
| S2 | Pass. 0 of 5 bad answers were called explained. All 5 were "not yet" |
| S3 | Pass. 5 of 5 right answers were called explained |
| S4 | Pass. 10 of 10 |
| S5 | Pass. The slowest took 3.2 seconds |
| S6 | Pass. The dearest cost 0.3 cents. All 10 together cost 2.5 cents |

In Pidgin, Deepgram wrote "dey" as "day", and Red Pen still understood the answer.

## With a real voice, 30 December 2026

I answered Student 8's question about the arrow keys myself, in Safari. The question was what `movePlayer` does while the start screen is showing.

**First try: FAILED.** I said the player still moves although we can't see it, and gave no real reason. That is half of the answer, but Red Pen said "Not yet" instead of "Explained part of it". It also heard one word wrong: "the player still moves" became "the player's team moves".

**The change:** if a student says correctly what the code does, but not why, it is "partly".

Written before the next run:

- **S7** My own words from this try are added to the test as they were heard, and must be called "partly". S1 to S6 must still pass. The mark in S2 is now none of 6, because this answer has no reason either.
- **S8** I give the full answer with my own voice, with the reason, and it must be called "explained".

### Result, 30 December 2026: both passed

- **S7** Pass. My half answer is now "partly". S1 to S6 passed again with 11 answers: 5 of 5 right ones explained, 0 of 6 others. The slowest took 3.1 seconds, and all 11 cost 2.8 cents.
- **S8** Pass. I said "So the player still moves because the code never checks if the game has started." It heard every word and called it explained.

This is one person, one quiet room and three spoken answers, and the wording of the last one was written before I said it. It shows that the whole way works with a real voice. It does not show how often it is right in a class.
