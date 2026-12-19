# Against All Odds: Year 9 STEM Probability

A static, dependency-free website for the Year 9 STEM probability unit. Plain HTML, CSS and JavaScript: no build step, no frameworks, no external fonts or CDNs, so it works offline and on locked-down school devices.

Aligned to Victorian Curriculum F–10 Version 2.0, Mathematics Year 9 Probability (VC2M9P01 to VC2M9P03) and the Science Inquiry strand.

## What is here

| Path | What it is |
|---|---|
| `index.html` | Home page with progress on each round |
| `learn/basics.html` | Warm-up: the basics of probability, with a worked example, an interactive and quick checks in each of five sections |
| `rounds/monty-hall.html` | Round 1: Win a Car. Predict, play, pool class data, simulate, explain, write the report |
| `practice/quiz.html` | Practice quiz with instant feedback, hints, worked solutions and a confidence check |
| `teacher/index.html` | Curriculum map, status and editing notes |
| `data/questions.js` | The question bank. Edit this to change questions |
| `assets/css/style.css` | All styles (includes print styles) |
| `assets/js/core.js` | Shared helpers: storage, answer parsing, header and footer, checklists, step locking |
| `assets/js/engine.js` | Question renderer: number, choice, Venn / two-way table, tree diagram, select-table |
| `assets/js/learn.js`, `quiz.js`, `montyhall.js`, `home.js` | Page-specific behaviour |

Round 2 (Yahtzee) is built (`rounds/yahtzee.html`, `assets/js/yahtzee.js`). The final round is intentionally not built yet.

## Run locally

Open `index.html` directly in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Publish with GitHub Pages

1. Push this folder to the `main` branch of a repository.
2. Settings, Pages, Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<account>.github.io/<repository>/`.

`.nojekyll` is included so GitHub serves the files as they are. Free GitHub plans generally require a public repository for Pages, so check your school's plan.

## Editing questions

Open `data/questions.js`. Each question is an object in `Y9.BANK`:

```js
B.m1 = {
  id: 'm1', type: 'num', level: 'guided', form: 'simplest',
  prompt: '<p>… P(green)? …</p>',
  answer: 1 / 4,
  hints: ['hint 1', 'hint 2'],
  wrong: [{ v: 5 / 12, msg: 'Specific feedback for this specific mistake.' }],
  worked: '<p>Worked solution.</p>'
};
```

To show it, add its id to a section in `Y9.QUIZ`, or put `<div data-question="m1"></div>` in any page. Answers are compared by value, so `2/5`, `0.4` and `40%` are all accepted unless `form: 'simplest'` is set.

## Privacy

Progress is saved in each student's own browser (localStorage). Nothing is sent to a server. Do not commit student data to the repository. Answers are visible in the page source, so this site suits practice, not secure assessment.

## Teacher preview

Add `?preview=1` to the Round 1 URL to open all locked steps.

## Licence note

Victorian Curriculum F–10 content elements © VCAA, licensed CC BY-NC. Check the licence terms before publishing any quoted curriculum text beyond the school.
