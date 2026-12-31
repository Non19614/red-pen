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

Nothing was built on these three.

# What I built instead

Only with what the connector allows: folders, uploads and downloads. Written before the run, 31 December 2026.

**A class register.** One spreadsheet, "Class register.xlsx", with one line for each problem and a sheet with what I asked for. Red Pen writes it, and reads back two columns that are mine.

- **B1** After the deploy it is in my Box by itself, and every problem on the page is in it.
- **B2** I write "yes" next to one problem and a sentence for the student next to another, and save. At most 10 minutes later, with nobody pressing anything, both are on the page, and the student's note has changed in the same way.
- **B3** I take both out again, and everything goes back to how it was.

**A photo of an assignment.** Box holds it, and Red Pen's own AI reads it.

- **B4** From `briefs/Maze game photo.jpg` it gets all 7 things I asked for, with no word changed and none added.
- **B5** It costs at most 2 cents, and nothing the second time.
- **B6** The same with a real photo from my phone.

### Result, 31 December 2026

- **B4** Pass on what was checked: all 7 lines came back from the photo, and the project would be checked against them.
- **B5** Pass. 0.6 cents.
- **B2, by hand: FAILED.** I couldn't edit the spreadsheet in Box myself, so a teacher like me would never use it. **The change:** each problem on the page now has "This is not a problem" and "Your words for the student". They go into the same register in Box. The file can still be changed there by anybody who has a program for it.
- **B1, B2 and B3 with the real Box: Pass**, with `./register-test.sh`. A program changed the two cells in the file, not a person, and saved it as a new version. Then it only waited.
  - B1: all 34 problems on the page were in the register.
  - B2: after 294 seconds the student's note in Box had my words, and the other problem was gone from it.
  - B3: after 304 seconds the note was as it was.
- **B6** Not done yet: a real photo from my phone.
