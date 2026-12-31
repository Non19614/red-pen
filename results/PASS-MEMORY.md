# Does the memory help? Written before marking the 3 projects, 28 December 2026

Order: calculator A, then calculator B, then a second timer. Red Pen first tries its own checks, then up to 4 taken from memory. A memory check that shows a problem its own checks already showed is marked "same", not "broke".

PASS: in calculator B or the second timer, at least one problem is "broke" from a memory check, filmed, and really there when the same clicks are done by hand in the lab.
FAIL: anything else. Then we do not claim that memory finds more bugs.

Weak point: one planner writes both lists, so it may leave a check out of its own list because memory already has it. A pass shows memory led to a find, not that it would have been missed without memory.

## Result: FAILED, 28 December 2026

By its letters the check passed: Student 3 shows problems labelled "from memory", filmed and real. The labels were wrong. The example given to the AI contained `"memory":0`, and it copied that onto every check. So nothing here shows that memory found anything. It also did harm: checks labelled "memory" are limited to 4, so Students 2 and 3 got fewer checks than they should have.

What was real: the problems. Repeated by hand in the lab without AI, on the marked version: `2 + 3 + 4 =` shows 36, `1.5` then Del shows -0.35, `2 + 3 =` then 4 shows 54, Enter on an empty timer counts below zero, and -5 starts a negative countdown.

What failed is our method, not the idea of a memory.

## Second check, written before it is run

Changed: Red Pen now writes its own list before memory is opened. A second, separate question may add at most 4 checks, each naming the old problem it repeats, and only if its own list does not cover it. The wrong labels are removed from the page.

Projects, not marked by Red Pen before: Tatadashi/odin-calculator at f8f45f1 (Student 5), then Alkaison/Calculator at 040cf9d (Student 6).

PASS: in at least one of the two, a memory check is marked "broke" and not "same", is filmed, really happens when the same clicks are repeated in the lab without AI, and clearly repeats the old problem it names.
FAIL: anything else. Then Red Pen keeps its memory only for what it does without doubt: naming the mistakes that several students share. We do not claim that memory finds more problems.

Even a pass is only two projects. We would say "in N of 2 projects", never a percentage.

## Result of the second check: PASSED in 1 of 2 projects, 28 December 2026

Student 5: Red Pen's own list had 9 checks. Memory added 2. One of them, "All 24 typed digits stay readable", repeats a problem found in Student 2's calculator. It broke, was filmed, and happened again when the same 24 clicks were repeated in the lab without AI: the number runs past the edge of the calculator.
Student 6: memory added 1 check. It showed a problem that Red Pen's own list had already covered, so it does not count.

What this is worth: one extra problem in two projects, and a small one. We may say "in 1 of 2 test projects, a problem from an earlier student led Red Pen to one its own list had missed". We may not say that memory makes Red Pen better in general.
