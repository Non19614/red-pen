# Does Red Pen work while nobody is watching?

30 December 2026.

It should look for new work every 5 minutes, day and night. A Sprite normally falls asleep when nobody uses it. I made `red-pen-desk` with sleeping switched off, but I had never checked that it really keeps looking.

## First check: passed, with one doubt

At 21:41 UTC the page was asked when it had last looked: 21:37:24. Then the test left it alone for 18 minutes. When it was asked again, at 21:59, it had last looked at 21:57:24. That is exactly 4 times 5 minutes later, so it kept its rhythm.

The doubt: somebody may have had the page open in a browser, and an open page keeps asking for news. So Red Pen now writes down, for each look, how long ago the page was last used.

## The night test

Written before the night. The page is closed in every browser.

- **N1** In 6 hours it looks at least 68 of 72 times.
- **N2** At least 60 of those are marked as "nobody had the page open".
- **N3** After the new version starts, Student 7 gets a note in Box with their own link, and nobody presses anything.

If N1 or N2 fails, the page does not say that it works alone.

## Result, 31 December 2026: N1 and N2 passed

From 22:02 to 08:37 UTC, 10 hours and 35 minutes, it looked 130 times. One look every 5 minutes makes about 127, and starting it adds a few more. 125 of the 130 were while nobody had the page open.

| | |
|---|---|
| N1 | Pass. Over the whole night it missed at most a few looks, so no 6 hours had fewer than 68 |
| N2 | Pass. 125, and 60 were needed |
| N3 | Red Pen's own log says that it left the note with the link at 22:02 UTC, as soon as it started. Nobody pressed anything |

No new work came in that night, so this shows that it keeps looking. That it also marks what it finds, without a press, was seen on 29 December with Student 7's second zip.
