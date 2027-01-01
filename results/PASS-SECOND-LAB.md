# Can the desk do its work without being able to delete or copy anything?

Written before the run, 1 January 2027. `./deploy.sh` runs it, and so does `./second-lab.sh` with the name of the clean copy.

"Before and after" needs a second lab, the same as the first. Until now the desk made one for each run and deleted it, so it needed Fly's permission to delete, and that covered the lab too. Two other ways [failed](PASS-CARETAKER.md) [first](PASS-LABEL.md). Now the second lab is made once, when Red Pen is set up. It stays, asleep, and is wiped like the first one.

- **S1** Without the permission, the desk asks Fly for a copy of the lab, and Fly refuses. There is room for a third Sprite at that moment, so a refusal is about the permission.
- **S2** The permission to copy is given for one moment, the second lab is made, and the permission is taken away again. The second lab is as locked as the first: no ordinary website, no connector.
- **S3** The desk wipes the second lab: a file on its disk and a mark in its memory are both gone, and it answers again.
- **S4** The desk tries to delete the second lab, and Fly refuses. It carries the same label as the lab, so it stands in for it. The lab itself is never the target.
- **S5** Both labs are still there.

If one of them fails, the desk gets its old permissions back and LIMITS.md stays as it is.

## Run of 1 January 2027: S1 to S5 PASSED

| | What happened |
|---|---|
| S1 | The desk asked for a copy of the lab. Fly: `Forbidden` (403) |
| S2 | The second lab was made, and the permission was taken away again. It answers the desk, opens no ordinary website, can still install packages, and has no connector |
| S3 | The file on its disk and the mark in its memory were both gone after the wipe, and it answered again |
| S4 | The desk tried to delete it. Fly: `Forbidden` (403), and it was still there |
| S5 | Both labs were there, and answered |

What the desk may still do to a lab: use it, wipe it, and stop it. Nothing else.

Then **Before and after** was pressed twice on the live page, by a visitor with no code. Both runs finished, in 51 and 57 seconds. The second lab was ready in 12 seconds the first time and in 5 the second.
