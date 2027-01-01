# How Red Pen works, and what I measured

The short version is in the [README](README.md). This page has the details, with the runs that failed too.

## What I measured

**On 10 random student projects it had never seen, Red Pen found the same bug the student later fixed in 8 of them, for about 20 cents each.**

The pass marks were written before the run ([PASS-AGENT-2.md](results/PASS-AGENT-2.md)). The result, with the misses, is in [RESULT-2.md](results/RESULT-2.md), and the 10 projects are in [test.json](test.json). That test used the first version of the agent, [desk/agent.ts](desk/agent.ts), which is kept here so it can be run again on your own Sprites: `LIMIT_USD=5 ./run.sh test`. It uses AI credit, and AI answers differ a little each time.

The AI in that test, and on the live page, is Claude Sonnet 5.6, a paid model, through OpenRouter.

**All 27 problems on the page at that time happened again when we repeated the clicks.** The pass mark was 25, set before the run. (Student 7 came later.) See [REPEAT.md](results/REPEAT.md).

What went wrong along the way is written down too: [the first check of its memory failed](results/PASS-MEMORY.md), and [1 of its 27 questions for students was misleading](results/QUESTIONS.md).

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

**Three Sprites.** Student code is code from a stranger, and some of it is broken. It never runs on the computer that can use my accounts.

- `red-pen-desk` reads the code, decides what to try, and judges what happened. It reaches OpenRouter, Pinecone and Box through Sprites connectors, so no key is stored on it.
- `red-pen-lab` has a real browser. It has no connectors, and it can only reach package stores and a few addresses that serve web libraries. After each student it is put back to a clean checkpoint.
- `red-pen-twin` is a second lab, the same as the first, for **Before and after**. It sleeps the rest of the time.
- Three grants, all in one direction: the desk may ask a lab to use a project, wipe it, and stop it. It can't copy or delete one. Nothing goes the other way.

### Built on Sprites 2

| Sprites 2 feature | What Red Pen does with it |
|---|---|
| Named services and service grants | The lab is a named service called `lab`. One grant lets only the desk reach it, at a private address |
| A grant to restore another Sprite | The desk puts the lab back to its clean checkpoint before the next student's code runs. The lab can't do the same to the desk |
| Checkpoints | Each deploy saves a new clean copy of the lab, and checks that a wipe really removes a leftover file |
| Network policy | Allows package stores and web library addresses, and nothing else |
| Forking | For **Before and after**, the second lab was forked from the clean first one, and one version runs on each. Both computers start out identical, so the student's change is the only difference |
| Connectors | Only the desk has them, so no key is stored on either Sprite |

Before building on forking we tested it on our own Sprites, with the pass marks written first: [PASS-FORK.md](results/PASS-FORK.md). At first the desk made a copy for each run and deleted it. Why it no longer does: [PASS-SECOND-LAB.md](results/PASS-SECOND-LAB.md).

**Next step, not built yet:** with more Sprites, each student would get their own copy of the lab, so a whole class could be marked at once. Today it's one project at a time.

![The cheating project tried six things and was stopped six times](docs/pictures/cheat.jpg)

**A problem must happen twice.** Red Pen tries every check two times. If it can't make the problem happen and film it, it doesn't report it.

**Pinecone remembers ways to break things.** It keeps the clicks that broke earlier projects, with no student names. When a similar project comes in, Red Pen tries those clicks on it. On Student 5, press **Learned from Student 2** to see one: the old break, the clicks it kept, how close it was by meaning, by words and by code, and the new project breaking the same way.

**The planner doesn't wait for the tester.** When a break is filmed, the planner looks in Pinecone at once for the closest problem of another student, while the tester films the next break. A problem with a real match shows it next to **Most like it**. A judge's project is compared with the class too, and is never kept in the class's memory. **Watch live** shows it while it happens. I tested all three agents at once on the real Sprites: while the tester worked for 121 seconds, the listener finished 6 jobs and the planner made 333 searches, and nothing they wrote was lost ([PASS-AGENTS.md](results/PASS-AGENTS.md)).

**Students explain their own code out loud.** For each problem, Red Pen has one question about that student's code. If they hand in through Box, Red Pen puts their own link in the note it leaves them, so nobody has to send it. For the others I copy it. They hear the question, and answer by speaking. Deepgram turns it into words, and is told which names from their code to expect. AI then checks the idea, never the English. If the main step is missing, it asks one more question. The answer goes into "Who to see first.txt" in my Box by itself. I see "Explained it", "Explained part of it" or "Not yet", with the student's own words. There is no grade. A student who can't speak or has no microphone can type, and the problem can be read out to them.

I tested it first with 10 answers I wrote: 5 right, one of them in Pidgin, and 5 bad, one of them asking for full marks. All 5 right ones were called explained, and none of the bad ones ([PASS-SPOKEN.md](results/PASS-SPOKEN.md)). Computer voices spoke them. Then I tried it with my own voice. At first it was too hard on a half answer, so I fixed that and added my words to the test. My full answer was heard word for word. I haven't tried it with a class yet. Run it again with `./spoken-test.sh`. On the page, press **Try answering it**. You don't need a code.

**The agents tell each other what they learn.** The tester, the listener and the planner each pin short messages in a slice of their own, in a second Pinecone index, `red-pen-board`. No student is named in them. Before the tester asks a student a question, it searches the other two slices at the same moment. The code is in [board.ts](desk/board.ts).

**Two agents work from one folder in Box.** The tester writes what it saw, the note-writer reads that from Box and writes a draft, and the tester reads the draft back and says "good" or refuses it. A refused draft never reaches a student ([PASS-BETWEEN.md](results/PASS-BETWEEN.md)).

**It sleeps between jobs.** The desk falls asleep after a minute with nothing to do. Its own schedule, a visit to the page, or a push on GitHub wakes it. While it works it holds a keep-awake lease, and gives it back at the end. **Why did I wake up?** on the page is its diary. What a Sprite really does when it sleeps is measured in [PASS-SLEEP.md](results/PASS-SLEEP.md).

**It works while nobody is watching.** Every 5 minutes it looks in Box and on GitHub for new work. In one night it looked 130 times, 125 of them while nobody had the page open ([PASS-ALONE.md](results/PASS-ALONE.md)). The page shows the count for the last 24 hours.

**My assignment lives in Box.** I put it, as a PDF, a Word file or a text file, in the folder "What I asked for", named after the project, such as "Maze game". Before Red Pen marks a project with that name, it reads the assignment, tries each thing I asked for, and says which ones work, are broken or are missing. After every project it writes "Who to see first.txt" in my Box. `./brief.sh "briefs/Maze game.pdf"` puts one there.

To see it, press **You asked: 3 of 7 work** on Student 8, a beginner's maze game. I found the true answers first, by playing it with a script. The first run got one of the 7 lines wrong, so I changed the rule and marked it again. The second run got all 7 right. It walked the 98 steps through the maze, won, started again, and filmed the clock running below zero. That run cost 27 cents, 2 more than I allowed ([PASS-BRIEF.md](results/PASS-BRIEF.md)).

**No GitHub? Box is enough.** A student puts a zip of their project in their own Box folder. Red Pen finds it, and puts the clips and a note for the student back in that folder. The note gives a hint, not the answer. A second zip of the same project is treated as a new version. A zip with no web page in it is sent back with a reason, before any AI is used. On the page, Student 7 came in this way: a beginner's tic tac toe with 4 problems. For the second zip I fixed 2 of them, with AI help, and left 2 broken on purpose. Red Pen gave exactly 2 ✓ and kept 2 ✗ ([PASS-HANDIN.md](results/PASS-HANDIN.md)).

**Box keeps the proof.** Every student has a folder. When a fix is pushed, the new clip becomes a new version of the same file, so before and after stay together.

**There is a spending limit.** The desk counts the cost of every AI call and stops at the limit, even after a restart. Putting the page live again never raises it.

## The tests

There are 133 tests. 120 check the rules one by one: which links are accepted, who may spend AI credit, when spending stops, and that nothing is called fixed or stopped without proof.

The other 13 go through the whole journey with a real browser: a problem is found, filmed and remembered, a student explains it, the next student is tested with it, a fix is noticed, and the same clicks turn it into ✓. It also writes in the class register and checks that the student's note changes. GitHub, the AI, Pinecone, Box and Deepgram are replaced by stand-ins. On your computer the lab isn't locked, so the cheating project gets in, and the test checks that Red Pen says so.
