# Can the desk copy the lab? Written before the test, 29 December 2026

The idea: when a student pushes a fix, run the old and the new version at the same time, on two identical copies of the lab, with the same clicks.

All must be true:

- F1 The desk makes a copy of the clean lab by itself, with no key or token.
- F2 The copy answers the desk within 60 seconds of being asked for.
- F3 The copy is as locked as the lab: no ordinary website, no connectors.
- F4 With the same clicks at the same time, the old version breaks on the lab and the new version works on the copy.
- F5 The desk deletes the copy, and the real lab still works.

If any of them fails, we stop.

## Result, 29 December 2026: all five passed

- F1 passed. The copy was made in 1.6 seconds, without a token.
- F2 passed. It answered 8.4 seconds after it was asked for.
- F3 passed. No ordinary website could be opened, package stores could, and no connector could be used.
- F4 passed. Student 1's timer, same clicks at the same time: 00:06 before the fix, 24:53 after it.
- F5 passed. The desk deleted the copy, and the lab still worked.

One run, on `red-pen-desk` and `red-pen-lab`. After this, "Before and after" was built.

To run it again on your own Sprites: `./fork-test.sh`. It needs Student 1 from our class, so change the project in `desk/fork-test.ts` first.
