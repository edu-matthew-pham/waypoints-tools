// Independent learner examples, adapted from the three browser walkthroughs.
// Keys are the actual lesson headings. Never derive answers from the checks.
export const actions = {
  'type-your-first-page': {
    'Type a heading': async (a) => {
      await a.append('<h1>Our walks');
      await a.incomplete();
      await a.type('</h1>');
      await a.see('h1', 'Our walks');
    },
    'Add a sentence': async (a) => {
      await a.append('\n<p>We explore the hills.</p>');
      await a.see('p', 'We explore the hills.');
    },
    'Add a picture': async (a) => {
      await a.append('\n<img src="images/forest.svg" alt="Trees on our walk">');
      await a.see('img[alt="Trees on our walk"]');
    },
    'Add a list': async (a) => {
      await a.append('\n<ul>\n  <li>Boots</li>\n</ul>');
      await a.incomplete();
      await a.key('ArrowUp', 'End');
      await a.type('\n<li>Hat</li>\n<li>Water</li>');
      await a.see('li:nth-child(3)', 'Water');
    },
    'Lose a closing tag': async (a) => {
      await a.replace('</h1>', '');
      await a.answer(0);
      await a.replace('Our walks', 'Our walks</h1>');
    },
    'See it as a visitor': async (a) => {
      await a.preview();
      await a.click('Back to editing', '[data-do=preview]');
      await a.save();
    },
  },
  'same-page-two-ways': {
    'Start a new page': (a) => a.newPage('Built'),
    'Add the first three parts': async (a) => {
      await a.add('Heading', 'Our walks');
      await a.add('Paragraph', 'We explore the hills.');
      await a.add('Image');
      await a.incomplete();
      await a.pick('.props [value=forest]');
      await a.see('img');
    },
    'Add the list': async (a) => {
      await a.add('List', 'Boots');
      await a.key('Enter');
      await a.type('Hat');
      await a.key('Enter');
      await a.type('Water');
      await a.see('li:nth-child(3)', 'Water');
    },
    'Look underneath': async (a) => {
      await a.panel('Code');
      await a.answer(0);
    },
    'Read the outline': async (a) => {
      await a.panel('Outline');
      await a.answer(0);
    },
    'Choose a look': async (a) => {
      await a.style();
      await a.pick('.looks.style [value=editorial]', 'Editorial');
      await a.home();
      await a.answer(0);
    },
    'Make it yours': async (a) => {
      await a.click('Built', '.pages [data-page]:has-text("Built")');
      await a.add('Paragraph', 'Bring a raincoat.');
      await a.preview();
      await a.save();
      await a.click('', '[name=step-done]');
    },
  },
  'whats-inside-a-component': {
    'Add a hero': async (a) => {
      await a.newPage('Trips');
      await a.add('Hero');
      await a.incomplete();
      await a.edit('h1', 'Our trips');
      await a.edit('section p', 'We meet every Friday.');
    },
    'Open it up': async (a) => {
      await a.panel('Outline');
      await a.answer(0);
    },
    'Find its class': async (a) => {
      await a.click('Hero', '.tree [data-tag="section.hero"]');
      await a.panel('Code');
      await a.answer(0);
    },
    'Put yours in a box': async (a) => {
      await a.home();
      await a.code();
      await a.key('Control+Home');
      await a.type('<section>\n');
      await a.pause();
      await a.replace('</p>', '</p>\n</section>');
      await a.panel('Outline');
      await a.answer(0);
    },
    'Give it a class': async (a) => {
      await a.panel('Code');
      await a.pause();
      await a.replace('<section>', '<section class="hero">');
      await a.see('section.hero h1');
      await a.heroColour();
      await a.answer(0);
    },
    'Spell it wrong': async (a) => {
      await a.pause();
      await a.checkSequence();
      await a.replace('"hero"', '"heroo"');
      await a.answer(2);
      await a.pause();
      await a.replace('"heroo"', '"hero"');
      await a.save();
    },
  },
  'improve-a-page': {
    'Be the visitor': (a) => a.answer(2),
    "What's missing?": (a) => a.answer(2),
    'Fix the banner': async (a) => {
      await a.edit('section p', 'Thursdays, at the back gate.');
      await a.edit('section a', 'Join us');
    },
    'Update a card': async (a) => {
      await a.edit('article h2', 'Build');
      await a.edit('article p', 'Nest boxes.');
    },
    'Add a list': async (a) => {
      await a.panel('Outline');
      await a.click('Card row', '.tree [data-tag^="div.card-row"]');
      await a.add('Heading', 'What to bring');
      await a.add('List', 'A hat');
      await a.key('Enter');
      await a.type('Water');
      await a.see('li', 'Water');
    },
    'Be the visitor again': async (a) => {
      await a.preview();
      await a.answer(0);
      await a.save();
    },
  },
  'improve-your-own-site': {
    'Finish the banner': async (a) => {
      await a.last();
      await a.edit('section a', 'Come along');
      await a.linkHome();
    },
    'Answer another question': async (a) => {
      await a.panel('Outline');
      await a.click('Page', '.tree [data-tag=body]');
      await a.add('Heading', 'What to bring');
      await a.add('Paragraph', 'A hat.');
      await a.see('p', 'A hat.');
    },
    'Try it on someone': async (a) => {
      await a.preview();
      await a.answer(0);
      await a.save();
    },
  },
  'one-change-whole-site': {
    'Change the colours': async (a) => {
      await a.newPage('About');
      await a.add('Hero');
      await a.style();
      await a.pick('.looks.colours [value=night]');
      await a.home();
      await a.answer(0);
    },
    'Find where the colours are': async (a) => {
      await a.panel('Code');
      await a.click('css/style.css', '#tab-css');
      await a.changeColour();
      await a.answer(0);
    },
    'Add one more card': async (a) => {
      await a.panel('Outline');
      await a.copyCard();
      await a.answer(1);
      await a.exportSite();
    },
  },
};
