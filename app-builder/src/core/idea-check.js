// "Will it suit your idea?" (2.60.0): a few optional questions beside "What should the app do?" in Create with text / AI.
// Most people can't tell from a list of limits whether their idea fits, so an answer App Builder can't meet says at once what
// happens instead (note), and every answer tells the AI how to build (forAi). Pure. Keep the limits true as App Builder grows.
export const IDEA_QUESTIONS = [
  { id: 'who', ask: 'Who will use it?', answers: [
    { id: 'one', say: 'Just me', forAi: 'One person uses it, on one device.' },
    { id: 'devices', say: 'Me, on a few devices',
      note: 'Your phone won’t know what you typed on your computer. It’s easiest to pick one and stick with it. If you ever swap, you can back up on one and restore on the other.',
      forAi: 'One person wants it on a few devices, but records don\'t move between devices by themselves. Add a Back up button and a Restore button, and say in the app what each is for.' },
    { id: 'people', say: 'Several people',
      note: 'You won’t see what each other types in the app, because everyone gets their own copy. But if it’s one list you all look after, like a roster or a band’s songs, it can live in a Google Sheet. You all change the sheet, and the app shows the latest. That only suits things anyone could read. Sharing private records takes an online database called Supabase, and you may want a developer’s help with that.',
      forAi: 'Several people want to use it, but what they type in the app isn\'t shared between devices. If the idea is mostly one list they all look after, and nothing in it is private, use a table from a Google Sheet, which they all change in the sheet. Otherwise, build it for one person who keeps the records, with a column for who each row is about or who added it. Then don\'t write anything in the app that suggests other people will see a change, and say in the overview that sharing isn\'t in this version.' },
  ] },
  { id: 'device', ask: 'What will you use it on?', answers: [
    { id: 'phone', say: 'Phone', device: 'phone', forAi: 'It\'s mostly used on a phone.' },
    { id: 'computer', say: 'Computer', device: 'web', forAi: 'It\'s mostly used on a computer.' },
  ] },
  { id: 'private', ask: 'Will you keep anything private in it?', answers: [
    { id: 'no', say: 'No', forAi: 'Nothing in it is private.' },
    { id: 'yes', say: 'Yes',
      note: 'Anyone who picks up your phone or computer could read it, and a PIN in the app won’t stop them. Keep it on a device only you use, and leave out anything you’d hate someone else to see.',
      forAi: 'It will hold private things. Don\'t add a PIN, a password or a sign-in screen, because one made in the app protects nothing. Ask only for the details the job needs, and say in the overview that anyone using the device can read them.' },
  ] },
  { id: 'closed', ask: 'Does it need to do things while it’s closed, like send reminders?', answers: [
    { id: 'no', say: 'No', forAi: 'Nothing has to happen while it\'s closed.' },
    { id: 'yes', say: 'Yes',
      note: 'It can’t do things by itself while it’s closed. But when you open it, it can show who needs a reminder today, with a button that starts the email or text for you.',
      forAi: 'They want things to happen while it\'s closed, such as reminders, which can\'t be done. Show what is due today at the top of the first screen, with a button on each that starts the email, call or text for the person to send. Never say that anything is sent by itself.' },
  ] },
];

// What the idea wanted and App Builder hasn't got, listed under a plan and again under the finished app (Matthew, 29 Dec 2026). It comes after
// the code blocks. A reply copied without its code marks has the list straight after the app, so it's cut off before reading
export const MISSING = 'Missing from App Builder:';
export const withoutMissing = (text) => String(text ?? '').replace(/^[ \t#>*_-]*Missing from App Builder\b[\s\S]*$/im, '');

const answerOf = (q, answers) => q.answers.find((a) => a.id === answers?.[q.id]);

// The same answers, for planning an app first (app-plan.js): there's no overview yet, and a question is welcome
export function planNotes(answers = {}) {
  const given = IDEA_QUESTIONS.map((q) => answerOf(q, answers)).filter(Boolean);
  return [
    ...given.map((a) => `- ${a.forAi.replace(/ in the overview/g, ' when you show me the plan')}`),
    '',
    'The app can\'t share what\'s typed in it between people or devices (it can only show a list from a Google Sheet that several people change), keep anything secret, do anything while it\'s closed, send a message by itself, take payments, or connect to other companies\' services. If the idea needs one of these, plan the closest thing that does work.',
    'It can add up, count, average, compare, sort, filter, pick at random, work with dates and times, follow rules (if this, then that), go through a table row by row, and give warnings and suggestions.',
    'It does have text, buttons, boxes to type in, choices, tick lists, switches, sliders, tabs, menus, lists, tables, cards, charts, calendars, pictures, photo galleries, a camera, drawing, sound, video, timers, printing and backups. Extensions add maps, QR codes, speech, sensors, AI chat by copy and paste, and code.',
  ];
}

// What the prompt for a new app says about the idea: the answers given, then what can't be done, whether or not they were asked
export function ideaLines(answers = {}) {
  const given = IDEA_QUESTIONS.map((q) => answerOf(q, answers)).filter(Boolean);
  return [
    ...(given.length ? ['', '## How it will be used', ...given.map((a) => `- ${a.forAi}`)] : []),
    '',
    '## Make it worth using',
    'Don\'t stop at boxes, lists and a filter: a spreadsheet can do that. Have the app do something with what people put in, such as working out an answer, warning them, suggesting what to do next, or saving them a job. Choose what suits the idea, keep it to one or two things, and name them in the overview.',
    '',
    '## If part of the idea won\'t work',
    'The app can\'t share records between people or devices, keep anything secret, do anything while it\'s closed, send a message by itself, take payments, or connect to other companies\' services (apart from what the extensions below do). If the idea needs one of these, make the first bullet of the overview say plainly which part won\'t work and what the app does instead, then build the closest version that does work. Don\'t ask questions first: where something isn\'t clear, choose something sensible and say what you chose.',
  ];
}
