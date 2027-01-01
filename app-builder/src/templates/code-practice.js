// Two apps about coding, one for Python and one for web pages: each task has some code to finish, and checks that say whether it's right (the Code box, in the Code
// extension). The tasks and the checks are two tables, so a new task is a few new rows and no new events.
const row = (...cells) => `  | ${cells.map((c) => c.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, '\\n')).join(' | ')} |`;
const PYTHON = [
  ['Double it', 'Make double(n) give back twice the number it is given.', 'def double(n):\n    return n\n\nprint(double(4))\n', 'The line that starts with return is the answer. Change what comes after it. * means times.'],
  ['Say hello', 'Make greet(name) give back Hello, then the name. greet("Mia") should give Hello Mia', 'def greet(name):\n    return "Hello"\n\nprint(greet("Mia"))\n', 'Join two pieces of text with +, and don’t forget the space after Hello.'],
  ['Pass or not', 'Make passed(mark) give back True when the mark is 50 or more, and False when it isn’t.', 'def passed(mark):\n    return mark > 50\n\nprint(passed(50))\n', 'Try it with exactly 50. What does > say about two numbers that are the same?'],
  ['Add them up', 'Make total(prices) give back all the prices in the list added together.', 'def total(prices):\n    answer = 0\n    for price in prices:\n        answer = price\n    return answer\n\nprint(total([3, 5, 2]))\n', 'The loop goes through the prices one at a time. Each time, answer should grow by price.'],
];
const PYTHON_CHECKS = [
  ['0', 'double(4)', '8'], ['0', 'double(0)', '0'], ['0', 'double(-3)', '-6'],
  ['1', 'greet("Mia")', '"Hello Mia"'], ['1', 'greet("Sam")', '"Hello Sam"'],
  ['2', 'passed(80)', 'True'], ['2', 'passed(50)', 'True'], ['2', 'passed(49)', 'False'],
  ['3', 'total([3, 5, 2])', '10'], ['3', 'total([7])', '7'], ['3', 'total([])', '0'],
];

const PAGES = [
  ['A heading', 'Give the page a heading (h1) that says Reef Club.', '<p>We meet on Fridays.</p>\n', 'A heading goes between <h1> and </h1>. Put it above the paragraph.'],
  ['A list', 'Turn the three animals into a list, with one li for each.', '<h1>Seen on the reef</h1>\n<ul>\n  <li>Turtle</li>\n  Clownfish\n  Octopus\n</ul>\n', 'Look at how Turtle is written, and do the same for the other two.'],
  ['Some colour', 'Make the heading navy, using CSS.', '<style>\n  h1 {\n    color: black;\n  }\n</style>\n\n<h1>Reef Club</h1>\n<p>We meet on Fridays.</p>\n', 'Change the word after color: and keep the semicolon.'],
  ['A button that works', 'Each press of the button should add 1 to the number.', '<button id="add">Seen one!</button>\n<p>Turtles: <b id="total">0</b></p>\n\n<script>\n  let turtles = 0;\n  document.querySelector("#add").onclick = () => {\n    turtles = 1;\n    document.querySelector("#total").textContent = turtles;\n  };\n</script>\n', 'It works once. What should turtles be after the second press?'],
];
const PAGE_CHECKS = [
  ['0', 'count("h1")', '1'], ['0', 'text("h1")', '"Reef Club"'], ['0', 'count("p")', '1'],
  ['1', 'count("li")', '3'], ['1', 'text("li:last-child")', '"Octopus"'],
  ['2', 'style("h1", "color")', '"rgb(0, 0, 128)"'], ['2', 'style("p", "color")', '"rgb(0, 0, 0)"'],
  ['3', 'click("#add"), text("#total")', '"1"'], ['3', 'click("#add"), text("#total")', '"2"'], ['3', 'click("#add"), text("#total")', '"3"'],
];

const practice = (name, lang, tasks, tests) => `# App ${name}

- event text: 3
- rearrange on phones: on
- size: wide
- extension code
- variable n = 0
- table tasks: title, ask, start, hint

  | title | ask | start | hint |
  |---|---|---|---|
${tasks.map((t) => row(...t)).join('\n')}

- table tests: task (number), try (text), expect (text)

  | task | try | expect |
  |---|---|---|
${tests.map((t) => row(...t)).join('\n')}

# Function ShowTask()
- TitleText.text = tasks[n].title
- PlaceText.text = "Task {n + 1} of {count(tasks)}"
- AskText.text = tasks[n].ask
- AnswerBox.text = tasks[n].start
- Filter AnswerBox by "task" == n
- SaidText.text = "Change the code, then press Run."
- NextButton.enabled = false

# Screen Practice

- TitleText: text ""; x: 40; y: 60; width: 380; height: 44
- PlaceText: text ""; x: 40; y: 32; width: 380; height: 28
- AskText: text ""; x: 40; y: 112; width: 380; height: 110
- AnswerBox: code box; checks: tests; x: 450; y: 32; width: 710; height: 640

  ~~~${lang}
${tasks[0][2].trimEnd().split('\n').map((l) => (l ? '  ' + l : l)).join('\n')}
  ~~~

- SaidText: text ""; x: 40; y: 310; width: 380; height: 150
- HintButton: button "Hint"; x: 40; y: 244; width: 120; height: 48; colour: "#5a6478"
- NextButton: button "Next"; x: 180; y: 244; width: 160; height: 48

## Screen starts
- ShowTask()

## HintButton clicked
- SaidText.text = tasks[n].hint

## AnswerBox finished
### AnswerBox.passed == AnswerBox.total
- SaidText.text = "That’s right."
- NextButton.enabled = true
### Else
- SaidText.text = AnswerBox.wrong

## AnswerBox failed
- SaidText.text = AnswerBox.problem

## NextButton clicked
### n < count(tasks) - 1
- n = n + 1
- ShowTask()
### Else
- SaidText.text = "You’ve finished every task."
- NextButton.enabled = false
`;

export const codePractice = {
  id: 'code-practice',
  title: 'Code Practice',
  tier: 'common',
  blurb: 'Finish each piece of Python, run it, and see which checks it passes. The tasks and checks are two tables, so you can write your own.',
  tags: ['Python', 'Code box', 'Tables'],
  text: practice('Code Practice', 'python', PYTHON, PYTHON_CHECKS),
};
export const pagePractice = {
  id: 'web-page-practice',
  title: 'Web Page Practice',
  tier: 'common',
  blurb: 'Finish four small web pages, from a heading to a button that counts. Each page is drawn beside its code, and checked.',
  tags: ['HTML and CSS', 'Code box', 'Tables'],
  text: practice('Web Page Practice', 'html', PAGES, PAGE_CHECKS),
};
