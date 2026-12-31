# Can the planner find the one lesson that helps most of the class?

Written before the run, 31 December 2026.

The tester has left about 30 open problems from 8 students. The planner copies them into its own slice of the Pinecone index, searches once for each of them to see which other students have the same idea wrong, and plans one lesson.

- **P1** Every open problem is in the planner's slice, and each was searched.
- **P2** Some mistakes were already given the same name in two students' projects. The name is not stored or searched here. For at least 80% of those, the search finds the other student among the first 5.
- **P3** The lesson is for at least 2 students, and each of them has an open problem that belongs to it. I read those myself too.
- **P4** It costs at most 3 cents.
- **P5** "Next lesson.txt" is in my Box.

If one fails, the planner stays switched off, and the README does not talk about it.

Nobody has answered out loud as a student yet, only as a visitor, and visitors are not saved. So in this run everything comes from the tester. The listener's part is only checked by the tests with stand-ins.

## Result, 31 December 2026: all five passed

- **P1** Pass. 31 open problems, 31 searches.
- **P2** Pass. For 9 of 9, the other student was found.
- **P3** Pass. The lesson is "Check what is happening before acting on input", for 6 students. All 11 problems behind it were read again: in each, the code forgets which stage it is in, such as before Start, after = or after a win. Student 2's is the weakest fit.
- **P4** Pass. 2.1 cents.
- **P5** Pass.

I teach code, I read the lesson, and I would teach it. No class has had it yet.

One sentence talked about its "slips", which a teacher never sees. That sentence is now taken out, and the planner is told not to write it.
