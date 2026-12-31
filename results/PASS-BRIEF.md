# Can Red Pen tell if a student built what I asked for?

Written before the run, 30 December 2026.

The brief is [briefs/Maze game.txt](../briefs/Maze%20game.txt), 7 lines, read from Box. The project is a public beginner's maze game, `jaredden1/Maze-Escape-Project-One`, version `415d459`. Red Pen has never seen it.

The true answers were found first, without AI, by playing the game with a script:

| What I asked for | True answer |
|---|---|
| Moves with the arrow keys | Works |
| Cannot walk through walls | Works |
| Nobody can move before the start | **Broken.** You can even win without pressing Play |
| A countdown, and a message when you lose | Works |
| A message when you win | Works. It takes 98 steps |
| A restart button during the game | **Missing** |
| A second game works like the first | **Broken after a win:** the clock runs past zero. It works after a loss |

"Not sure" is an honest answer for the win and for the second game, because both need 98 steps.

- **B1** Red Pen finds the brief by itself and answers 6 to 8 lines.
- **B2** The arrow keys and the walls are called working.
- **B3** Moving before the start is called broken, with a clip that shows it. The restart button is called missing.
- **B4** No line gets a wrong answer. "Works" for the second game counts as right only if it was tried after a loss.
- **B5** "Who to see first.txt" is in Box and names the right student.
- **B6** It costs at most 25 cents.

If B1, B2, B3 or B4 fails, the page does not claim this.

## First run, 30 December 2026: FAILED

Student 8, 23.6 cents. Red Pen read the PDF version of the brief, which has the same words.

| | |
|---|---|
| B1 | Pass. It answered 7 lines |
| B2 | Pass |
| B3 | Pass. The clip shows the player away from START before the first key of the game |
| B4 | **FAILED.** It called the countdown broken. The countdown works. It only breaks in a second game after a win, and that is the last line of the brief |
| B5 | The page names Student 8 first |
| B6 | Pass |

Everything else was right. It even found all 98 steps, won, and filmed the second game counting to -18.

**Why:** one broken try made the whole line broken, so one bug counted against two lines. The rule was wrong, not what Red Pen saw.

**The change:** a line that worked in one try and broke in another now says "Works, but not always", with the clip.

## Second run

Written before the run. Same project, same brief, marked from the start. B1 to B6 stay the same, with this added to B4:

- The countdown must say "Works" or "Works, but not always". Both are true.
- Moving before the start must still say "Broken", not the softer answer.
- The second game must say "Broken" or "Works, but not always". "Works" is right only if it was tried after a loss and not after a win.

### Result, 30 December 2026: all 7 answers right, but B6 FAILED

| | |
|---|---|
| B1 | Pass. It answered 7 lines |
| B2 | Pass |
| B3 | Pass |
| B4 | Pass. The countdown says "Works, but not always". Moving before the start and the second game say "Broken". No line is wrong |
| B5 | The page names Student 8 first |
| B6 | **FAILED.** It cost 27.0 cents, and I allowed 25 |

It also found a third problem that was not on my list: after a loss, the arrow keys still move the hidden player, so the next game does not begin at START. I checked this by script, and it is true.

The higher cost is one more round of checks and one more clip. The price in LIMITS.md now says up to 27 cents. This is one project, marked twice. It does not show how often Red Pen is right on other assignments.
