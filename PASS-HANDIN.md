# Can a student hand in work through Box?

Written before the code, 29 December 2026. H1 to H5 run on the real Box, desk and lab, without AI.

- **H1** A zip put in a student's Box folder is found.
- **H2** It opens in the locked lab, and a click in it works.
- **H3** A second zip of the same project is seen as a new version, not as a new project. The first version can still be opened.
- **H4** The note for the student is saved in their folder, and a later note becomes version 2 of the same file.
- **H5** A zip with no web page in it is refused before any AI is asked, and the student gets a note that says why.
- **H6** (uses AI, only with permission) A real project handed in through Box is marked, and after a fixed zip at least one ✗ turns into ✓.

If one of H1 to H5 fails, it is not switched on.

## Result: H1 to H5 PASSED, 29 December 2026

Run with `./handin-test.sh` on the real Box, desk and lab. H6 has not been run yet.

For H6: L-Bauer/odin_tic_tac_toe, first at 8f299e0, then at its author's next version, 435e574 ("Fix bug"). In the first version three in a row does not end the game. In the second the board is cleared. Both were checked by hand in a practice lab, without AI, before H6.

### H6, first half: 29 December 2026

The first version was marked in 3 minutes 22 seconds for $0.142. Red Pen found 4 problems, and all 4 happen again when the same clicks are made in a practice lab without AI. The clips and a note are in the student's Box folder.

### The second zip was changed before it was used

The plan was to hand in the author's next version. The same 4 click lists, tried on it without AI, showed that it still never tells the players who won and that O still starts after a reset. By what Red Pen asked for, nothing is really fixed there, so it cannot test whether a real fix is noticed.

Instead the second zip is our own change to the first version, written with AI help. It is not the author's work. It fixes two problems on purpose and leaves two:

- fixed: a win is announced and the game stops; a reset lets X start again
- left alone: the draw that is called too early; the draw that is never announced

Pass mark for H6, written before running: the two fixed ones turn into ✓ and the two others do not.

### H6: PASSED, 29 December 2026

Red Pen gave 2 ✓ and kept 2 ✗, exactly the ones named above. The second look cost $0.057. The clips became version 2 of the same files in Box. This is one project with a fix made for the test, so it shows that the way works, not how often it works.
