// An app about coding: each task has some code to finish, and checks that say whether it's right (the Code box, in the Code
// extension). The tasks and the checks are two tables, so a new task is a few new rows and no new events.
const row = (...cells) => `  | ${cells.map((c) => c.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, '\\n')).join(' | ')} |`;
const TASKS = [
  ['Double it', 'Make double(n) give back twice the number it is given.', 'def double(n):\n    return n\n\nprint(double(4))\n', 'The line that starts with return is the answer. Change what comes after it. * means times.'],
  ['Say hello', 'Make greet(name) give back Hello, then the name. greet("Mia") should give Hello Mia', 'def greet(name):\n    return "Hello"\n\nprint(greet("Mia"))\n', 'Join two pieces of text with +, and don’t forget the space after Hello.'],
  ['Pass or not', 'Make passed(mark) give back True when the mark is 50 or more, and False when it isn’t.', 'def passed(mark):\n    return mark > 50\n\nprint(passed(50))\n', 'Try it with exactly 50. What does > say about two numbers that are the same?'],
  ['Add them up', 'Make total(prices) give back all the prices in the list added together.', 'def total(prices):\n    answer = 0\n    for price in prices:\n        answer = price\n    return answer\n\nprint(total([3, 5, 2]))\n', 'The loop goes through the prices one at a time. Each time, answer should grow by price.'],
];
const TESTS = [
  ['0', 'double(4)', '8'], ['0', 'double(0)', '0'], ['0', 'double(-3)', '-6'],
  ['1', 'greet("Mia")', '"Hello Mia"'], ['1', 'greet("Sam")', '"Hello Sam"'],
  ['2', 'passed(80)', 'True'], ['2', 'passed(50)', 'True'], ['2', 'passed(49)', 'False'],
  ['3', 'total([3, 5, 2])', '10'], ['3', 'total([7])', '7'], ['3', 'total([])', '0'],
];

export default {
  id: 'code-practice',
  title: 'Code Practice',
  tier: 'data',
  blurb: 'Finish each piece of Python, run it, and see which checks it passes. The tasks and checks are two tables, so you can write your own.',
  tags: ['Python', 'Code box', 'Tables'],
  text: `# App Code Practice

- event text: 3
- size: wide
- extension code
- variable n = 0
- table tasks: title, ask, start, hint

  | title | ask | start | hint |
  |---|---|---|---|
${TASKS.map((t) => row(...t)).join('\n')}

- table tests: task (number), try (text), expect (text)

  | task | try | expect |
  |---|---|---|
${TESTS.map((t) => row(...t)).join('\n')}

# Function ShowTask()
- TitleText.text = tasks[n].title
- PlaceText.text = "Task {n + 1} of {count(tasks)}"
- AskText.text = tasks[n].ask
- AnswerBox.text = tasks[n].start
- Filter AnswerBox by "task" == n
- SaidText.text = "Change the code, then press Run."
- NextButton.enabled = false

# Screen Practice

- TitleText: text "Code practice"; x: 40; y: 60; width: 380; height: 44
- PlaceText: text ""; x: 40; y: 32; width: 380; height: 28
- AskText: text ""; x: 40; y: 112; width: 380; height: 110
- AnswerBox: code box; checks: tests; x: 450; y: 32; width: 710; height: 640

  ~~~python
  def double(n):
      return n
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
`,
};
