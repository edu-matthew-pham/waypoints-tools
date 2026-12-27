import { bytesToDataUrl } from '../core/media.js';

const config = {
  question: 'Which sentence is evidence that the tanks reduced mains water use?',
  sentences: [
    'The council installed new rainwater tanks at the school.',
    'The school used less mains water during the following month.',
    'The library opened on Tuesday.',
  ],
  answer: 1,
};
export function readingPage(html, content = config) {
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_READING_CONFIG__', () =>
    JSON.stringify(content).replace(/</g, '\\u003c'))), 'text/html;charset=utf-8');
}
const object = (name, kind, x, y, w, h, text = '', extra = {}) => ({
  name, kind, instanceVars: [], instances: [{ id: name, x, y, w, h, text, visible: true, vars: {}, ...extra }],
});
const event = (id, cond, actions) => ({ id, else: false, conds: [cond], actions, children: [] });
export default {
  id: 'reading-analysis',
  title: 'Reading Evidence (HAX)',
  tier: 'advanced',
  blurb: 'Select evidence in a fictional passage. A reusable HAX component sends answer results into App Builder events.',
  tags: ['Embed', 'Reading', 'Component adapter'],
  pageUrl: 'templates/reading-analysis.html',
  prepare(project, html) {
    if (!html.includes('__WP_READING_CONFIG__')) throw new Error('Missing reading widget configuration');
    project.pages[0].data = readingPage(html);
  },
  make() {
    return {
      version: 2, name: 'Reading Evidence', device: 'wide', features: { level: 4 }, variables: [],
      pages: [{ name: 'reading', data: '' }],
      screens: [{ id: 'main', name: 'Reading', objects: [
        object('Title', 'text', 24, 12, 1140, 34, 'Reading evidence: school rainwater tanks (fictional)'),
        object('Reading', 'embed', 24, 56, 790, 640, '', { page: 'reading', sends: 'result, correct, attempts', listens: 'question, retry' }),
        object('Feedback', 'text', 836, 78, 340, 60, 'Select evidence, then check your answer.'),
        object('Attempts', 'text', 836, 154, 340, 42, 'Attempts: 0'),
        object('RetryButton', 'button', 836, 220, 300, 48, 'Try another answer'),
        object('Note', 'text', 836, 292, 340, 110, 'The quiz sends only a result and attempt count. The passage and selected sentence stay inside the widget.'),
      ], events: [
        event('result', { type: 'onEmbedSends', target: 'Reading', message: 'result' }, [{ type: 'setText', target: 'Feedback', value: 'Reading.result' }]),
        event('attempts', { type: 'onEmbedSends', target: 'Reading', message: 'attempts' }, [{ type: 'setText', target: 'Attempts', value: '"Attempts: {Reading.attempts}"' }]),
        event('retry', { type: 'onClicked', target: 'RetryButton' }, [{ type: 'sendToEmbed', target: 'Reading', message: 'retry', value: 'true' }, { type: 'setText', target: 'Feedback', value: '"Select evidence, then check your answer."' }]),
      ] }],
    };
  },
};
