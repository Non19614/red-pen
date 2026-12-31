# Red Pen

**Red Pen uses every student's project until it breaks, then gives the teacher a short clip of the problem and a note to send back.**

[**Watch the demo (1 min 36 s)**](docs/red-pen-demo.mp4) or [**open the live page**](https://red-pen-desk-caope.sprites.app) (no sign-in).

[![A student's calculator on the right shows 35 after 1 + 2 = and 5. On the left: what should happen, where in the code, a hint, and a question to ask the student](docs/pictures/problem.jpg)](https://red-pen-desk-caope.sprites.app)

I teach students how to code online. One of them built a maze game with ChatGPT. When I asked how the code works, the answer was that ChatGPT said to do it like this. Then the student went silent.

I also spend hours getting projects to run, chasing errors, and writing the same feedback again. So I built an agent that does those parts, and tells me who needs me first.

## Judges: 3 minutes

Open the [live page](https://red-pen-desk-caope.sprites.app). No sign-in, and none of this needs a code.

1. **Watch it break again.** Open a problem and press **Do these clicks again now**. A real computer repeats the clicks while you wait.
2. **Answer out loud.** Press **Try answering it** and explain a student's code with your voice. Try a wrong answer first.
3. **See it check my assignment.** On Student 8, press **You asked: 3 of 7 work**.
4. **See the teacher's Box.** Further down, **I work out of your Box** shows the files Red Pen leaves there.
5. **See it remember.** On Student 5, press **Learned from Student 2**.
6. **Let a cheat try.** At the bottom, a cheating project really tries to get out of the lab.

To mark a project of your own, use the code in my submission. It marks up to 2 for each of you, while there is AI credit.

## What it does by itself

Every 5 minutes it looks for new work, day and night. When something new comes in, it:

1. reads my assignment from Box
2. opens the project on a separate computer and uses it like a real person
3. films what breaks, and only keeps what it can make happen twice
4. leaves the student a note with hints, and one question about their own code
5. updates the class register in my Box. If I say there, or on the page, that something isn't a problem, or add words for the student, it changes the note
6. listens to their answer, and updates "Who to see first" in my Box

When the student sends a fix, it repeats the same clicks and turns ✗ into ✓.

## Three agents, one shared memory

Each has its own job and its own instructions. They run on the same Sprite, and leave work for each other in Pinecone and in my Box folder. They don't wait for each other: while the tester films the next break, the planner is already comparing the last one with the class.

| Agent | Reads | Leaves for the others |
|---|---|---|
| **The tester** | My assignment and the student's code | The clicks that broke it, the clips, and a note for the student |
| **The listener** | The student's spoken answer | What they could not explain yet, in the class register |
| **The planner** | What both of them left, one search for each open problem | One short lesson that helps the most students at once |

## Who it makes things easier for

- **A student who explains better by talking than by writing** answers out loud. Rough English and Pidgin are fine: it listens for the idea.
- **A student who finds reading hard** can have the problem and the question read out.
- **A student who can't speak, or has no microphone,** can type instead.
- **I** can press **Read this to me** and hear who to see first, and my next lesson, while I get ready for class.

## What breaks without each part

| Part | What it does here | Without it |
|---|---|---|
| **Sprites** | Two computers. The desk holds the connectors. The lab runs student code, has no keys, and is wiped each time | A stranger's code would run next to my accounts |
| **Box** | Holds my assignments, takes in zips, gives back clips and notes, and keeps a class register I can write in | It wouldn't know what I asked for, students without GitHub couldn't hand in, and I couldn't correct it |
| **Pinecone** | One index with a slice for each job. The tester tries old breaks on new projects, and the planner looks for the same idea across the class | Every student would start from zero, and nobody would see what the class shares |
| **Deepgram** | Reads questions, the lesson and "Who to see first" out loud, and turns spoken answers into words | A student who explains better by talking would have to write, and one who finds reading hard would get no help |

### Why Box, but not Box AI

Red Pen uses Box every day it runs. I wanted Box AI too, to read a photo of a printed assignment. I tried it, and got `403 endpoint is not supported by the Box connector`. The Fly.io connector lets through folders, uploads and downloads, and nothing else we tried. A key of my own would have worked around it, but then a secret would sit on the Sprite, and Red Pen's rule is that no key is ever stored there. So Box holds the photo, and Red Pen's own AI reads it. The day the connector allows Box AI, I would use it. What we tried is in [PASS-BOX.md](results/PASS-BOX.md).

## Does it work?

| What I checked | Result |
|---|---|
| 10 random student projects it had never seen | It found the bug the student later fixed in [8 of 10](results/RESULT-2.md) |
| 27 problems on the page, clicked again | [All 27 happened again](results/REPEAT.md) |
| 7 things I asked for in a maze game | First run 6 right, so I fixed a rule. [Second run 7 right](results/PASS-BRIEF.md) |
| 11 spoken answers, 5 of them right | [All 5 right ones explained, none of the others](results/PASS-SPOKEN.md) |
| My words in the class register, in the real Box | The student's note [changed by itself in 5 minutes](results/PASS-BOX.md) |
| A picture of a printed assignment | [All 7 lines read](results/PASS-BOX.md), for 0.6 cents |
| One lesson for the class, from 31 open problems | It chose one idea that [6 students](results/PASS-LESSON.md) are missing. I read it, and I would teach it |
| All three agents writing in one memory at once | In 121 seconds the listener did 6 jobs and the planner made 333 searches. [Nothing was lost](results/PASS-AGENTS.md) |
| A night with nobody there | It looked [130 times, 125 of them alone](results/PASS-ALONE.md) |

I wrote the pass marks before each run, and the failures are written down too. The 8 of 10 was measured with the first version of the agent. The spoken test used computer voices, and then my own. No class has used it yet.

More: [how it works and what I measured](HOW.md), and [what it can't do](LIMITS.md).

## Run the tests

You need Node 22 or newer. No keys and no cost:

```
git clone https://github.com/Non19614/red-pen.git
cd red-pen
./test.sh
```

## Set up your own

You need the [Fly.io CLI](https://fly.io/docs/flyctl/install/) with Sprites. Add OpenRouter, Pinecone, Box and Deepgram as connectors, and limit them to Sprites whose name starts with `red-pen-desk`. Then:

```
./setup.sh         # makes the two Sprites and locks the lab
./tools-check.sh   # makes the Pinecone index and the Box folder
./deploy.sh        # puts the page live and makes your teacher code
```

## Made with

Built during Fly.io Hack-mas 2026, with Claude as my coding partner. The page follows the layout of [Primer](https://www.framer.com/marketplace/templates/online-course/), a free Framer template, rebuilt in our own code with our own words and pictures. Fonts: Young Serif, Albert Sans and Azeret Mono, under the [Open Font License](web/licenses). Code: [MIT](LICENSE).
