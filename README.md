# Red Pen

**Red Pen uses every student's project until it breaks, then gives the teacher a short clip of the problem and a note to send back.**

[**Watch the demo (2 min 35 s)**](docs/red-pen-demo.mp4) or [**open the live page**](https://red-pen-desk-caope.sprites.app) (no sign-in).

[![A student's calculator on the right shows 35 after 1 + 2 = and 5. On the left: what should happen, where in the code, a hint, and a question to ask the student](docs/pictures/problem.jpg)](https://red-pen-desk-caope.sprites.app)

I teach students how to code online. I told a student to build a maze game in JavaScript, and the student used ChatGPT. When I asked for an explanation of how the code works, the answer was that ChatGPT said to do it like this. Then the student went silent and couldn't explain the logic. I had to walk them through it again until they understood how it works.

What annoys me most is how long I spend going through students' code one by one, getting their projects to run, chasing errors they could have caught themselves, and writing the same feedback again and again. It's even worse when the code works but the student can't explain it.

So I built an agent that does those parts, and tells me what to ask when we talk.

| What takes my time | What Red Pen does |
|---|---|
| Knowing who needs me first | Opens with one name and the reasons, and keeps the same note in my Box |
| Checking if they built what I asked for | Reads my assignment from Box and tries each line of it |
| Getting each project to run | Builds and opens it on a separate computer |
| Finding errors they could have caught | Clicks and types like a real person, and films what breaks |
| Writing the same feedback again | Writes a note I can copy, and shows which students made the same mistake |
| Checking if they really fixed it | Notices when they push or add a new zip, repeats the same clicks, and turns ✗ into ✓ |
| Code that works but can't be explained | Gives me one question to ask about their own code, and what to listen for |

## Try it

**Live page:** https://red-pen-desk-caope.sprites.app

1. Open a problem and watch the clip.
2. Press **Do these clicks again now**. Red Pen opens the student's project and repeats the same clicks while you wait. No AI is used, so it's free.
3. On Student 1, press **Before and after**, then **Run both now**. Red Pen copies the whole lab and runs the student's first and newest versions at the same moment, side by side.
4. On Student 5, press **Learned from Student 2**. You see the old break, and the same clicks breaking this project too.
5. Go to the bottom and press **Let a cheat try now**. A cheating project really tries to get out of the lab, and you see what happened.

![The class page: seven students, each with red crosses for problems and a tick for a fix](docs/pictures/class.jpg)

**Judges:** the code in my submission marks 2 projects of your choice for each of you, 8 in all. Put a GitHub link at the top and press **Mark it**. If Red Pen can't open a project, that one doesn't count.

The projects on the page are public beginner projects from GitHub, some in an older version. Their authors may have improved them since.

## Does it work?

**On 10 random student projects it had never seen, Red Pen found the same bug the student later fixed in 8 of them, for about 20 cents each.**

The pass marks were written before the run ([PASS-AGENT-2.md](PASS-AGENT-2.md)). The result, with the misses, is in [RESULT-2.md](RESULT-2.md), and the 10 projects are in [test.json](test.json). That test used the first version of the agent, [desk/agent.ts](desk/agent.ts), which is kept here so it can be run again on your own Sprites: `LIMIT_USD=5 ./run.sh test`. It uses AI credit, and AI answers differ a little each time.

The AI in that test, and on the live page, is Claude Sonnet 5.6, a paid model, through OpenRouter.

**All 27 problems on the page at that time happened again when we repeated the clicks.** The pass mark was 25, set before the run. (Student 7 came later.) See [REPEAT.md](REPEAT.md).

What went wrong along the way is written down too: [the first check of its memory failed](PASS-MEMORY.md), and [1 of its 27 questions for students was misleading](QUESTIONS.md).

## How it works

```
 GitHub link, or a zip in Box
          |
   red-pen-desk  ----- OpenRouter (thinks), Pinecone (remembers), Box (keeps clips)
   holds the connectors, never runs student code
          |
          |  "open this project, press these buttons, film it"
          v
   red-pen-lab
   runs student code, has no keys, wiped before the next student
```

**Two Sprites.** Student code is code from a stranger, and some of it is broken. It never runs on the computer that can use my accounts.

- `red-pen-desk` reads the code, decides what to try, and judges what happened. It reaches OpenRouter, Pinecone and Box through Sprites connectors, so no key is stored on it.
- `red-pen-lab` has a real browser. It has no connectors, and it can only reach package stores and a few addresses that serve web libraries. After each student it is put back to a clean checkpoint.
- Four grants, all in one direction: the desk may ask the lab to use a project, wipe it, copy it, and delete the copy. Nothing goes the other way.

### Built on Sprites 2

| Sprites 2 feature | What Red Pen does with it |
|---|---|
| Named services and service grants | The lab is a named service called `lab`. One grant lets only the desk reach it, at a private address |
| A grant to restore another Sprite | The desk puts the lab back to its clean checkpoint before the next student's code runs. The lab can't do the same to the desk |
| Checkpoints | Each deploy saves a new clean copy of the lab, and checks that a wipe really removes a leftover file |
| Network policy | Allows package stores and web library addresses, and nothing else |
| Forking | For **Before and after**, the desk copies the clean lab, runs one version on each, and deletes the copy. Both computers start out identical, so the student's change is the only difference |
| Connectors | Only the desk has them, so no key is stored on either Sprite |

Before building on forking we tested it on our own Sprites, with the pass marks written first: [PASS-FORK.md](PASS-FORK.md).

**Next step, not built yet:** with more Sprites, each student would get their own copy of the lab, so a whole class could be marked at once. Today it's one project at a time.

![The cheating project tried six things and was stopped six times](docs/pictures/cheat.jpg)

**A problem must happen twice.** Red Pen tries every check two times. If it can't make the problem happen and film it, it doesn't report it.

**Pinecone remembers ways to break things.** It keeps the clicks that broke earlier projects, with no student names. When a similar project comes in, Red Pen tries those clicks on it. On Student 5, press **Learned from Student 2** to see one: the old break, the clicks it kept, how close it was by meaning, by words and by code, and the new project breaking the same way.

**Students explain their own code out loud.** For each problem, Red Pen has one question about that student's code. If they hand in through Box, Red Pen puts their own link in the note it leaves them, so nobody has to send it. For the others I copy it. They hear the question, and answer by speaking. Deepgram turns it into words, and is told which names from their code to expect. AI then checks the idea, never the English. If the main step is missing, it asks one more question. The answer goes into "Who to see first.txt" in my Box by itself. I see "Explained it", "Explained part of it" or "Not yet", with the student's own words. There is no grade. A student who can't speak or has no microphone can type, and the problem can be read out to them.

I tested it first with 10 answers I wrote: 5 right, one of them in Pidgin, and 5 bad, one of them asking for full marks. All 5 right ones were called explained, and none of the bad ones ([PASS-SPOKEN.md](PASS-SPOKEN.md)). Computer voices spoke them. Then I tried it with my own voice. At first it was too hard on a half answer, so I fixed that and added my words to the test. My full answer was heard word for word. I haven't tried it with a class yet. Run it again with `./spoken-test.sh`. On the page, press **Try answering it**. You don't need a code.

**It works while nobody is watching.** Every 5 minutes it looks in Box and on GitHub for new work. In one night it looked 130 times, 125 of them while nobody had the page open ([PASS-ALONE.md](PASS-ALONE.md)). The page shows the count for the last 24 hours.

**My assignment lives in Box.** I put it, as a PDF, a Word file or a text file, in the folder "What I asked for", named after the project, such as "Maze game". Before Red Pen marks a project with that name, it reads the assignment, tries each thing I asked for, and says which ones work, are broken or are missing. After every project it writes "Who to see first.txt" in my Box. `./brief.sh "briefs/Maze game.pdf"` puts one there.

To see it, press **You asked: 3 of 7 work** on Student 8, a beginner's maze game. I found the true answers first, by playing it with a script. The first run got one of the 7 lines wrong, so I changed the rule and marked it again. The second run got all 7 right. It walked the 98 steps through the maze, won, started again, and filmed the clock running below zero. That run cost 27 cents, 2 more than I allowed ([PASS-BRIEF.md](PASS-BRIEF.md)).

**No GitHub? Box is enough.** A student puts a zip of their project in their own Box folder. Red Pen finds it, and puts the clips and a note for the student back in that folder. The note gives a hint, not the answer. A second zip of the same project is treated as a new version. A zip with no web page in it is sent back with a reason, before any AI is used. On the page, Student 7 came in this way: a beginner's tic tac toe with 4 problems. For the second zip I fixed 2 of them, with AI help, and left 2 broken on purpose. Red Pen gave exactly 2 ✓ and kept 2 ✗ ([PASS-HANDIN.md](PASS-HANDIN.md)).

**Box keeps the proof.** Every student has a folder. When a fix is pushed, the new clip becomes a new version of the same file, so before and after stay together.

**There is a spending limit.** The desk counts the cost of every AI call and stops at the limit, even after a restart. Putting the page live again never raises it.

## Run the tests

You need Node 22 or newer. No keys and no cost:

```
git clone https://github.com/Non19614/red-pen.git
cd red-pen
./test.sh
```

There are 115 tests. 102 check the rules one by one: which links are accepted, who may spend AI credit, when spending stops, and that nothing is called fixed or stopped without proof.

The other 13 go through the whole journey with a real browser: a problem is found, filmed and remembered, a student explains it, the next student is tested with it, a fix is noticed, and the same clicks turn it into ✓. GitHub, the AI, Pinecone, Box and Deepgram are replaced by stand-ins. On your computer the lab isn't locked, so the cheating project gets in, and the test checks that Red Pen says so.

## Set up your own

You need the [Fly.io CLI](https://fly.io/docs/flyctl/install/) with Sprites. Add OpenRouter, Pinecone, Box and Deepgram as connectors, and limit them to Sprites whose name starts with `red-pen-desk`. Then:

```
./setup.sh         # makes the two Sprites and locks the lab
./tools-check.sh   # makes the Pinecone index and the Box folder
./deploy.sh        # puts the page live and makes your teacher code
```

## Limits

Read [LIMITS.md](LIMITS.md). The short version: it helps a teacher look, it does not give marks, and it misses things.

## Made with

Built during Fly.io Hack-mas 2026, with Claude as my coding partner. The page follows the layout of [Primer](https://www.framer.com/marketplace/templates/online-course/), a free Framer template, rebuilt in our own code with our own words and pictures. Fonts: Young Serif, Albert Sans and Azeret Mono, under the [Open Font License](web/licenses). Code: [MIT](LICENSE).
