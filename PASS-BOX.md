# Can Box do more than keep files?

Written before the run, 31 December 2026. Nothing here uses my AI credit. Box AI uses Box's own monthly units.

Red Pen can't read a photo or a scan of an assignment, because there are no typed words in it. Box AI says it can. And the state of each student is only on Red Pen's page and in one text file, not on the students' folders.

- **X1** Through the Fly.io connector, Box AI reads `briefs/Maze game photo.jpg` (a picture I made to look like a photo of a printed page) and gives back all 7 things I asked for, with none added.
- **X2** Red Pen can write a short state on a folder, and read it back.
- **X3** Red Pen can put named values on a folder (Box metadata), and read them back.

If X1 fails, the page and README keep saying that a photo can't be read. X2 and X3 are separate: each is only built if it passed.

## Result, 31 December 2026: X1, X2 and X3 FAILED

For all of them the answer was the same: `403 endpoint is not supported by the Box connector`. Fly.io's Box connector lets through folders, uploads and downloads. It stops Box AI, changes to a folder, metadata and deleting. So this says nothing about how good Box AI is. My request never reached it.

I could reach Box AI with a key of my own. But Box's access tokens end after 60 minutes, so the secret that makes new ones would have to be stored on the Sprite. Red Pen keeps no keys there, so I didn't do that.

Nothing was built on these three, and a photo of an assignment still can't be read.
