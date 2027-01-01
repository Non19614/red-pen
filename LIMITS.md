# What Red Pen does not do

**It does not give marks, and it does not prove cheating.** "Ask them this" gives a teacher a question to ask. What the answer means is up to the teacher. AI wrote both the question and the answer, and it can be wrong: 1 of 27 was misleading when we checked ([QUESTIONS.md](results/QUESTIONS.md)).

**It misses things.** In our test it found the bug the student later fixed in 8 of 10 projects, not in all of them. When it finds nothing, the page says "Nothing wrong seen". That is not the same as "nothing is wrong".

**It checks what you asked for only as well as it can see it.** AI splits your brief into lines, chooses the clicks for each, and judges what happened. "Works" means it saw it work, not that it always works. "I could not find it" comes from reading the code and the page. A brief is found by its file name, so a project with another name is marked without one. It reads PDF, Word (.docx), text files and photos (JPG, PNG). A photo is read by Red Pen's own AI, once, for about a cent, and it can read a word wrongly. Box AI could do it, but the Fly.io connector doesn't let that through ([PASS-BOX.md](results/PASS-BOX.md)). A PDF that is only a scan has no words it can read, and it says so. It reads the first 4,000 letters. Lines without a problem of their own are not tried again on a new version, and the page says so.

**"Start with" is a simple rule, not a judgement of the student.** First come projects that miss what you asked for, then those with most to fix, then those whose mistakes others make too.

**The test is small.** 10 projects, one run, and one judge: Claude, the AI that also helped build Red Pen, and which had read the fixes. The pass marks were written before the run. Of 37 problems reported, 1 was wrong and 2 more can be argued about. The numbers belong to the version tested on 28 December 2026. The part that plans the checks was changed afterwards, and the test was not run again.

**The memory is a small help so far.** Our first check of it failed. In the second, a problem from an earlier student led Red Pen to one its own list had missed in 1 of 2 projects. Two projects cannot show that memory makes it better in general ([PASS-MEMORY.md](results/PASS-MEMORY.md)).

**It works with web pages only.** The project must be public on GitHub and must open in a browser: plain HTML, or a build made with npm. It cannot use projects that need a sign-in, a database or their own server.

**The lab is locked, not sealed.** Student code cannot reach ordinary websites, but it can reach package stores and a few addresses that serve web libraries, because many projects need them. The lab's own program runs on the same Sprite as the student's code, so a determined student could tamper with it while their own project is being used. It could spoil their own result. It would find no keys there, and the lab is wiped before the next student.

**Wiping depends on Sprites.** Red Pen puts the lab back to a saved copy. If that fails, it stops instead of carrying on with a dirty lab.

**Not every wake has been seen yet.** The schedule and a page visit have woken the real desk. A push on GitHub can wake it too, if the student's project has a webhook, but that has only been tried in tests. The lease was measured on a test Sprite, and the real desk has taken it twice, for **Before and after**. It has not marked a new project since it got one. The schedule finds new work on GitHub within 5 minutes in any case.

**The two agents in Box are new.** They ran on one real project so far. The tester's check of a draft is a set of rules and not AI: it knows the names in the code and what it saw, and a draft could still give a hint away in plain words.

**The 60 answers were not written by students.** Claude wrote them, and the pass marks, before the run. They went in as text, so they say nothing about how well a voice is heard.

**The desk may still wipe and stop the labs.** That is its job. It can't copy or delete one: it tried, and Fly refused ([PASS-SECOND-LAB.md](results/PASS-SECOND-LAB.md)). If somebody took over the desk, they could spoil a run or keep the labs busy, and they could use my accounts through the connectors, as the desk does. They would find no key.

**"Before and after" needs two versions** and a second lab, which is a third Sprite. On Fly's Free plan that is all the room there is. It shows the clicks that broke the first version. It does not check that the new version broke nothing else.

**One project at a time.** Marking took between 24 seconds and 7 minutes for each project so far.

**A student gets their question by themselves only through Box.** One question for each version they hand in, until they answer one. For students on GitHub, the teacher copies the link. Anybody who has the link can answer as that student.

**"Most like it" can be wrong.** It compares problems by meaning and by words, so two can look alike for different reasons. The page leaves out most weak matches, not all.

**The lesson is a suggestion.** The planner is AI, and it can group problems that only look alike. The students it names always come from real open problems. It plans again only when the class has changed, at most 3 times a day, for about 2 cents each. There is one lab, so the tester works on one project at a time. The planner compares each break while the tester films the next one, but it writes a new lesson only when the project is done.

**The class register is read every 5 minutes, not at once.** If I change it at the same moment as Red Pen, one of the two versions wins, so I close it when I'm done. If the file can't be read any more, Red Pen leaves it alone and stops updating it. Anybody I share that file with can write in it.

**A spoken answer is a hint, not proof.** AI decides if the idea is right, and it can be wrong both ways. A student could read out somebody else's words. It never says who wrote the code, and it gives no grade. The test used computer voices and 11 answers, and I spoke 3 more myself. A strong accent, a noisy room or a quiet microphone may give wrong words, so the page shows what it heard. It asks in English only. Red Pen doesn't save the recording. Deepgram receives it, and is asked not to train on it.

**The words can be read by anybody who can open the page.** My page is public so that judges can see it, and its students are "Student 1" to "Student 8". For a real class, keep the page private.

**Visitors can try 60 spoken answers in all, 6 each.** After that they can only read. A student gets 3 tries for each question.

**Only replays are free.** Marking a new project uses AI credit, about 10 to 33 cents. With less than 35 cents left it doesn't start a new project, and says so. That is why adding one needs a code. The judges' code marks 8 projects in all, 2 for each judge. It tells judges apart by a random word in their browser, so it is a fair share and not a lock. All AI work also stops at a set amount.

**Handing in through Box is only as private as the page.** The name of the student's Box folder is shown on the page, and so are the problems and parts of the code. Anyone who can add files to a student's folder can use the teacher's AI credit, up to 10 zips a day. Red Pen's note goes to the student without the teacher reading it first, and it can be wrong. The note says so.
