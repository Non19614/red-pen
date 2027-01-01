# Can the desk still harm the lab?

Written before the run, 1 January 2027. `./deploy.sh` runs it, and so does `./caretaker.sh` with the name of the clean copy.

Before this, the desk held Fly's permission to delete the copy of the lab. The copy has the same label as the lab, so the same permission covered the lab too. Now a third Sprite, the caretaker, holds all of it, and the desk may only ask.

- **K1** The desk asks the caretaker to wipe the lab. A file on its disk and a mark in its memory are both gone.
- **K2** The desk asks for a copy of the lab, and it is made.
- **K3** The desk then tries it all by itself: delete, wipe, stop and copy. Fly refuses each one. It tries to delete the copy and not the lab, because both carry the label that Fly checks.
- **K4** The caretaker deletes the copy when asked. Asked to delete the lab, it says no.
- **K5** The lab can't reach the caretaker. The caretaker can't open a website and has no connector.

If K1 or K2 fails, the desk keeps its permissions and LIMITS.md stays as it is. If K3 or K4 fails, the README does not say that the desk has no power over the lab.

## Run of 1 January 2027: K1 passed, K2 FAILED

- **K1 passed.** The desk asked, the caretaker wiped the lab, and both marks were gone.
- **K2 FAILED.** Fly refused to make the copy: `The Free plan is limited to 3 sprites` (402). The desk, the lab and the caretaker are three already, and "before and after" needs one more.
- K3 to K5 were not run.

So Red Pen does not use a caretaker. The script removed it and the desk kept its permissions. The code is on the branch [`caretaker`](https://github.com/Non19614/red-pen/tree/caretaker). What was tried next is in [PASS-LABEL.md](PASS-LABEL.md).
