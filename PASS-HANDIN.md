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
