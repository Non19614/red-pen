# Red Pen

**Red Pen uses every student's project until it breaks, then gives the teacher a short clip of the problem and a note to send back.**

[**Watch the demo (2 min 35 s)**](docs/red-pen-demo.mp4) or [**open the live page**](https://red-pen-desk-caope.sprites.app) (no sign-in).

[![A student's calculator on the right shows 35 after 1 + 2 = and 5. On the left: what should happen, where in the code, a hint, and a question to ask the student](docs/pictures/problem.jpg)](https://red-pen-desk-caope.sprites.app)

I teach students how to code online. One of them built a maze game with ChatGPT. When I asked how the code works, the answer was that ChatGPT said to do it like this. Then the student went silent.

I also spend hours getting projects to run, chasing errors, and writing the same feedback again. So I built an agent that does those parts, and tells me who needs me first.

## Judges: 3 minutes

Open the [live page](https://red-pen-desk-caope.sprites.app). No sign-in, and none of this needs a code.

1. **Watch it break again.** Open a problem and press **Do these clicks again now**. A real computer repeats the clicks while you wait.
2. **Answer out loud.** Press **Try answering it** and explain a student's code with your voice. Try a wrong answer first.
3. **See it check my assignment.** On Student 8, press **You asked: 3 of 7 work**.
4. **See it remember.** On Student 5, press **Learned from Student 2**.
5. **Let a cheat try.** At the bottom, a cheating project really tries to get out of the lab.

To mark a project of your own, use the code in my submission. It marks up to 2 for each of you, while there is AI credit.

## What it does by itself

Every 5 minutes it looks for new work, day and night. When something new comes in, it:

1. reads my assignment from Box
2. opens the project on a separate computer and uses it like a real person
3. films what breaks, and only keeps what it can make happen twice
4. leaves the student a note with hints, and one question about their own code
5. listens to their answer, and updates "Who to see first" in my Box

When the student sends a fix, it repeats the same clicks and turns ✗ into ✓.

## What breaks without each part

| Part | What it does here | Without it |
|---|---|---|
| **Sprites** | Two computers. The desk holds the connectors. The lab runs student code, has no keys, and is wiped each time | A stranger's code would run next to my accounts |
| **Box** | Holds my assignments, takes in zips, and gives back clips, notes and "Who to see first" | It wouldn't know what I asked for, and students without GitHub couldn't hand in |
| **Pinecone** | Remembers the clicks that broke earlier projects, and tries them on similar new ones | Every student would start from zero |
| **Deepgram** | Reads the question out, and turns the spoken answer into words | A student who explains better by talking would have to write |

## Does it work?

| What I checked | Result |
|---|---|
| 10 random student projects it had never seen | It found the bug the student later fixed in [8 of 10](RESULT-2.md) |
| 27 problems on the page, clicked again | [All 27 happened again](REPEAT.md) |
| 7 things I asked for in a maze game | First run 6 right, so I fixed a rule. [Second run 7 right](PASS-BRIEF.md) |
| 11 spoken answers, 5 of them right | [All 5 right ones explained, none of the others](PASS-SPOKEN.md) |
| A night with nobody there | It looked [130 times, 125 of them alone](PASS-ALONE.md) |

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
