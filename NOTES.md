# Notes for whoever updates this course

## Decisions
- Cloud sessions with GitHub are the main path. Working on your own computer is only a fold-out in lesson 1.
- Tickets live in GitHub Issues, so people use the number Claude gives them: the spec has a number too.
- New projects start from the **New repository** button in the session's repository menu. The official docs didn't mention it in December 2026, so its absence there isn't a reason to remove it. github.com/new stays as the backup.
- Readers start with their own idea, whatever its size. Don't tell them to pick a small one: lesson 2 sends huge ideas to `/wayfinder` and lesson 6.
- Lessons 1 to 5 are the course. Lessons 6 to 9 are optional and can be read in any order. Lesson 6 leads to lesson 3, because lesson 2 sends people with a huge idea there. The cheat sheet covers the course, plus one note on starting with `/wayfinder`.
- One habit is repeated everywhere: "put it on main" before leaving a session.

## Style
- The readers are not technical. Short sentences, everyday words, and a technical word only if they will meet it on screen.
- Italian is written as Italian, not translated word for word, and avoids assuming the reader's gender. App buttons keep their English names, because that is what people see.
- Yellow (`<code>`, `<pre>`) is only for what the reader types. File names are plain text.
- Quiz answers all have the same number of words, so that length doesn't give the right one away.
- Every lesson: one result, one question about an earlier lesson (except lesson 1), one best source.

## Monthly update
1. Run `node tools/check.js`. It prints which version of the skills people install today and where its files are.
2. Read the sources in `RESOURCES.md`. For the skills, read the `SKILL.md` of every skill the course teaches, at the address from step 1.
3. Compare them with the lessons and the cheat sheets. Change only what is now wrong, missing or misleading for a beginner. A better sentence is not a reason to change something.
4. Add a new skill only if a non-developer needs it, and then remove something less useful. The course must stay short.
5. Make every change in both languages, in the lessons and in the cheat sheets. If the number of minutes changes, update `index.html` and `README.md`.
6. The checks can't see whether the steps make sense. After any change, read two paths from start to end, in the lessons and in the cheat sheet: a normal idea (`/grill-with-docs`, lessons 1 to 5) and a huge one (`/wayfinder`, lessons 1, 2, 6, 3, 4, 5). In each step, check which session the reader is in and where their answers are.
7. Update the "Last checked" line in `README.md` with today's date and the version, even if nothing else changed.
8. Run `node tools/check.js` again. It must end with OK. If it doesn't and you can't fix it, publish nothing and say why.
