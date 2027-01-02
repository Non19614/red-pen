# Red Pen

**Red Pen uses every student's project until it breaks, then gives the teacher a short clip of the problem and a note to send back.**

[**Watch the demo (1 min 54 s)**](docs/red-pen-demo.mp4) or [**open the live page**](https://red-pen-desk-caope.sprites.app) (no sign-in).

[![A student's calculator on the right shows 35 after 1 + 2 = and 5. On the left: what should happen, where in the code, a hint, and a question to ask the student](docs/pictures/problem.jpg)](https://red-pen-desk-caope.sprites.app)

I teach students how to code online. One of them built a maze game with ChatGPT. When I asked how the code works, the answer was that ChatGPT said to do it like this. Then the student went silent.

I also spend hours getting projects to run, chasing errors, and writing the same feedback again. So I built an agent that does those parts, and tells me who needs me first.

## Judges, start here

Open the [live page](https://red-pen-desk-caope.sprites.app). No sign-in, and none of this needs a code.

| Do this | You see | Time |
|---|---|---|
| Open a problem and press **Do these clicks again now** | A real computer repeats the clicks, and the student's project breaks again | 30 seconds |
| Press **Try answering it**, and explain the student's code out loud | It tells a real reason from a confident wrong one. Try a wrong one first | 1 minute |
| Press **Why did I wake up?** | The Sprite's own diary: when it slept, for how long, and what woke it | 10 seconds |
| Further down, press **Two agents at work** | What the tester left in Box, what the note-writer made of it, and what the tester said about that | 20 seconds |
| On Student 8, press **You asked: 3 of 7 work** | My assignment, checked line by line | 20 seconds |
| At the bottom, let **the cheating project** try | It really tries to get out of the lab | 30 seconds |

To mark a project of your own, use the code in my submission. It marks up to 2 for each of you, while there is AI credit.

## What it does by itself

It sleeps until it is needed. Every 5 minutes its schedule wakes it to look for new work, day and night. When something new comes in, it:

1. reads my assignment from Box
2. opens the project on a separate computer and uses it like a real person
3. films what breaks, and only keeps what it can make happen twice
4. leaves the student a note with hints, and one question about their own code
5. updates the class register in my Box. If I say there, or on the page, that something isn't a problem, or add words for the student, it changes the note
6. listens to their answer, and updates "Who to see first" in my Box

When the student sends a fix, it repeats the same clicks and turns ✗ into ✓.

## Four agents, and how they talk

Each has its own job and its own instructions. They run on the same Sprite, and leave work for each other instead of waiting.

| Agent | Reads | Leaves for the others |
|---|---|---|
| **The tester** | My assignment, the student's code, and what the other agents wrote | The clicks that broke it, the clips, and what it saw |
| **The listener** | The student's spoken answer | What they could not explain yet |
| **The planner** | What both of them left, one search for each open problem | One short lesson that helps the most students at once |
| **The note-writer** | The tester's file, from Box | The first lines of the student's note: what to fix first, and why |

- **A message board in Pinecone.** The first index holds what broke. A second one is a board where the tester, the listener and the planner each pin short messages in a slice of their own, so they can all write at once. Before the tester asks a student a question, it searches the other two slices at the same moment, and asks about what this class finds hard.
- **One folder in Box.** The tester leaves a file there. The note-writer reads it from Box and writes a draft next to it. The tester reads the draft back, and refuses it if it gives the answer away. Then the student gets the plain note.

## Who it makes things easier for

- **A student who explains better by talking than by writing** answers out loud. Rough English and Pidgin are fine: it listens for the idea.
- **A student who finds reading hard** can have the problem and the question read out.
- **A student who can't speak, or has no microphone,** can type instead.
- **I** can press **Read this to me** and hear who to see first, and my next lesson, while I get ready for class.

## Why it needs Sprites

Red Pen runs code from people it doesn't know, for a few minutes at a time. So it needs computers that are never trusted, and one that can sleep.

| What Red Pen does | What a Sprite gives it |
|---|---|
| **Runs each student's code on a computer of its own** | The lab has no keys, and the network rules are set from outside it |
| **Wipes the lab after every student** | A saved clean copy is put back, and the lab is stopped cold. A file left on its disk and a mark left in its memory [were both gone](results/PASS-SLEEP.md) |
| **Shows "before and after" side by side** | A second lab, forked from the first, so the student's change is the only difference. It sleeps until somebody asks, and is wiped after each run |
| **Can't harm its own labs** | The desk reads strangers' words all day, so I made it try to copy a lab and to delete one. Fly said [Forbidden, both times](results/PASS-SECOND-LAB.md). It may only use, wipe and stop them |
| **Sleeps until there is work** | Its own schedule wakes it. In its first 2.5 hours it slept for 2 hours 20 minutes, and still looked every 5 minutes |
| **Stays awake while it marks** | A keep-awake lease, given back when the work ends |
| **Keeps my accounts out of reach** | Box, Pinecone, Deepgram and OpenRouter are connectors. No key is on any of the three Sprites |
| **Lets the desk reach the lab, and nobody else** | A named service and a grant. The labs have no public address |

## What we learned about Sprites

I measured the first three on a Sprite made for the test. [`./sleep-test.sh`](sleep-test.sh) makes one, runs it all in about 12 minutes, and deletes it. [All results, and the run that failed](results/PASS-SLEEP.md).

1. **A Sprite that falls asleep holds its programs still. It does not end them.** I started a 90-second job and left. After 110 seconds it had written 12 of its 90 lines. After the wake it finished all 90, with a gap of 104 seconds in the middle. With a lease it wrote 90 of 90 on time. So without a lease, work is late and not lost.
2. **A stop is different: it ends them, and it still does not clean.** After a warm or a cold stop, the program and the file in memory were gone, but the file on disk was still there. Only putting back the clean copy removed it. That is why the lab gets both.
3. **Waking is cheap enough to sleep between every job.** A command took 0.7 seconds longer after a warm stop and 1.6 seconds longer after a cold one, the mean of five each.

4. **A permission goes by label, and a copy gets the label of the original.** I let the desk delete the copy of the lab, and that let it delete the lab too. A separate Sprite to hold that power [failed](results/PASS-CARETAKER.md): my plan has room for three. A label of its own for the copy [failed](results/PASS-LABEL.md): Fly kept the old one. What worked was to stop deleting. The second lab stays, and the desk [needs neither permission](results/PASS-SECOND-LAB.md).

## What breaks without each partner

| Partner | What it does here | Without it |
|---|---|---|
| **Box** | Holds my assignments, takes in zips, gives back clips and notes, and keeps a class register I can write in. Two agents work from one folder in it | It wouldn't know what I asked for, students without GitHub couldn't hand in, and I couldn't correct it |
| **Pinecone** | Two indexes. One remembers what broke, and the tester tries old breaks on new projects. The other is the message board | Every student would start from zero, and the agents couldn't tell each other what the class finds hard |
| **Deepgram** | Reads questions, the lesson and "Who to see first" out loud, and turns spoken answers into words | A student who explains better by talking would have to write, and one who finds reading hard would get no help |

### Why Box, but not Box AI

Red Pen uses Box every day it runs. I wanted Box AI too, to read a photo of a printed assignment. I tried it, and got `403 endpoint is not supported by the Box connector`. The Fly.io connector lets through folders, uploads and downloads, and nothing else we tried. A key of my own would have worked around it, but then a secret would sit on the Sprite, and Red Pen's rule is that no key is ever stored there. So Box holds the photo, and Red Pen's own AI reads it. The day the connector allows Box AI, I would use it. What we tried is in [PASS-BOX.md](results/PASS-BOX.md).

## Does it work?

| What I checked | Result |
|---|---|
| 10 random student projects it had never seen | It found the bug the student later fixed in [8 of 10](results/RESULT-2.md) |
| 27 problems on the page, clicked again | [All 27 happened again](results/REPEAT.md) |
| 7 things I asked for in a maze game | First run 6 right, so I fixed a rule. [Second run 7 right](results/PASS-BRIEF.md) |
| **60 answers it had never seen, each judged twice** | [**None of the 30 wrong ones was ever called "explained". All 30 right ones were, both times**](results/PASS-ANSWERS.md), and that includes all 6 in Pidgin. 59 of 60 got the same result both times |
| 11 answers spoken out loud, 5 of them right | [All 5 right ones explained, none of the others](results/PASS-SPOKEN.md) |
| My words in the class register, in the real Box | The student's note [changed by itself in 5 minutes](results/PASS-BOX.md) |
| A picture of a printed assignment | [All 7 lines read](results/PASS-BOX.md), for 0.6 cents |
| One lesson for the class, from 31 open problems | It chose one idea that [6 students](results/PASS-LESSON.md) are missing. I read it, and I would teach it |
| All three agents writing in one memory at once | In 121 seconds the listener did 6 jobs and the planner made 333 searches. [Nothing was lost](results/PASS-AGENTS.md) |
| Two agents through one folder in the real Box | [All three files read back from Box](results/PASS-BETWEEN.md). One draft so far: true, and it gave nothing away |
| The desk tries to copy a lab, and to delete one | [Forbidden, both times](results/PASS-SECOND-LAB.md), after two other ways to do this failed |
| A night with nobody there | It looked [130 times, 125 of them alone](results/PASS-ALONE.md) |

I wrote the pass marks before each run, and the failures are written down too. The 8 of 10 was measured with the first version of the agent. Claude wrote the 60 answers, not students, and they went in as text. The first run of that test failed and is written down. The test with voices used computer voices, and then my own. No class has used it yet.

More: [how it works and what I measured](HOW.md), and [what it can't do](LIMITS.md).

## Run the tests

You need Node 20.15 or newer. No keys and no cost:

```
git clone https://github.com/Non19614/red-pen.git
cd red-pen
./test.sh
```

## Set up your own

You need the [Fly.io CLI](https://fly.io/docs/flyctl/install/) with Sprites. Add OpenRouter, Pinecone, Box and Deepgram as connectors, and limit them to Sprites whose name starts with `red-pen-desk`. Then:

```
./setup.sh         # makes the desk and the lab, and locks the lab
./tools-check.sh   # makes the first Pinecone index and the Box folder
./deploy.sh        # makes the second lab and the message board, and puts the page live
```

## Made with

Built during Fly.io Hack-mas 2026, with Claude as my coding partner. The page follows the layout of [Primer](https://www.framer.com/marketplace/templates/online-course/), a free Framer template, rebuilt in our own code with our own words and pictures. Fonts: Young Serif, Albert Sans and Azeret Mono, under the [Open Font License](web/licenses). Code: [MIT](LICENSE).
