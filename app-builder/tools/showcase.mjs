// The eight showcase apps on the For teachers page (teachers.html, written by tools/teachers-page.mjs at build): which
// template, what it suits, one line about it, and the clicks done before its picture (tools/teacher-pictures.mjs).
// Keep each line true to what the template does (check it in App Builder after changing a template).
export const SHOWCASE = [
  { id: 'flashcards', subjects: 'Any subject',
    line: 'Flip a card, mark it Got it or Review again, then retry only the ones missed. Change the questions in its Deck table.',
    steps: [{ click: 'FlipBtn' }, { click: 'GotItBtn' }, { click: 'FlipBtn' }] },
  { id: 'data-logger', subjects: 'Science, Maths',
    line: 'Type three timed trials; it works out the average, sorts the rows and draws a line chart as you go.',
    steps: [{ type: ['LabelInput', 'Ramp 40°'] }, { type: ['T1Input', '1.4'] }, { type: ['T2Input', '1.5'] }, { type: ['T3Input', '1.3'] }, { click: 'AddBtn' }] },
  { id: 'field-guide', subjects: 'Science, Geography',
    line: 'Take a photo, draw labels on it, record a voice note and keep each find in a gallery that stays between visits.',
    steps: [] },
  { id: 'story-guide', subjects: 'English, Health, History',
    line: 'A choose-your-path story over five screens, with a bag that remembers what you picked up. Write your own story or decision guide.',
    steps: [{ click: 'TakeLanternBtn' }, { click: 'CreekBtn' }] },
  { id: 'budget', subjects: 'Maths, Commerce',
    line: 'Add expenses by category; the money left, the budget bar and the spending chart update, and the list is kept.',
    steps: [{ type: ['ItemInput', 'Lunch'] }, { type: ['AmtInput', '12'] }, { click: 'AddBtn' }, { type: ['ItemInput', 'Bus'] }, { choose: ['CatPick', 'Transport'] }, { type: ['AmtInput', '6'] }, { click: 'AddBtn' }, { type: ['ItemInput', 'Movie'] }, { choose: ['CatPick', 'Fun'] }, { type: ['AmtInput', '15'] }, { click: 'AddBtn' }] },
  { id: 'jam-pad', subjects: 'Music',
    line: 'A beat grid, drum pads and a piano that marks the notes of a scale or the next note of a song. A to K on the laptop play it too. Works with a USB MIDI keyboard too.',
    steps: [] },
  { id: 'memory-match', subjects: 'Digital Technologies',
    line: 'A card game built from one card copied 16 times, a shuffle and a timer. Students read how it works, then change the cards or the rules.',
    steps: [{ click: ['Tile', 5] }] }, // one card: two that don't match turn back over before the picture
  { id: 'linear-explorer', subjects: 'Maths, Science',
    line: 'Drag the slope or press a button and watch the line change; the app reacts to the graph, so students can predict first.',
    steps: [{ click: 'Rising' }] },
];
