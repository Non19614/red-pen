# Are the "Ask them this" answers true?

28 December 2026. Red Pen wrote one question and one "what to listen for" for each of the 27 problems in 6 projects. It cost $0.096.
Each answer was compared with the project's code at the version Red Pen had marked. One judge: Claude, the AI that also helped build Red Pen.

**26 of 27 were right. 1 was misleading.**

The misleading one: PauloMBorges/odin-calculator, "Typing 24 digits cuts off the start of the number". Red Pen said that a long number has nothing to wrap at. The student's CSS has `word-wrap: break-word`, written for exactly this. It does not work there because `#display` is a flex box: in a browser the text stays on one line, 445 pixels wide in a 320 pixel box. Without `display: flex` it wraps onto two lines. A student who mentions the rule understands their code, and the answer would have made them look wrong.

What changed: Red Pen is now told to look for lines that seem to prevent the problem and to say why they do not work. The card also tells the teacher to look before judging. The 26 of 27 is the result before this change.
