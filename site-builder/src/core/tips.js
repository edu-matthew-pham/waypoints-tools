// Friendly accessibility tips for a built page. Tips say what to do, never what's wrong, and never mark or block.
// No DOM: runs in Node.
// Colours are left out here: lookVars() keeps text readable, and Settings already explains a low-contrast main colour.
//
//   pageTips(page) -> [{ id, kind, text, where }] in page order
//     kind: 'link-text' | 'form-label' | 'heading-level' | 'image-alt'
import { walk } from './tree.js';
import { describe } from './types.js';
import { RICH, parse } from './markdown.js';

const tokenText = (list) => list.map((t) => (t.type ? tokenText(t.children) : t.text)).join('');
function hasBlankLink(text) {
  const check = (list) => list.some((t) => (t.type === 'a' ? !tokenText(t.children).trim() : t.children && check(t.children)));
  return check(parse(String(text ?? '')));
}

export function pageTips(page) {
  if (!page || typeof page.html === 'string') return [];
  const tips = [];
  let prevHeading = 0;

  for (const { node } of walk(page)) {
    const { id, type, props = {} } = node;
    if (type === 'link' || type === 'button') {
      if (!String(props.text || '').trim()) {
        tips.push({
          id,
          kind: 'link-text',
          where: describe(node),
          text: type === 'button'
            ? 'Add words to this button so people know what it does.'
            : 'Add words to this link so people know where it goes.',
        });
      }
    } else if (RICH.includes(type) && hasBlankLink(props.text)) {
      tips.push({
        id,
        kind: 'link-text',
        where: describe(node),
        text: 'Add words inside this link so people know where it goes.',
      });
    } else if (type === 'form') {
      const blank = (props.fields || []).map((f, i) => (!String(f?.label || '').trim() ? i + 1 : 0)).filter(Boolean);
      if (blank.length === 1) {
        tips.push({
          id,
          kind: 'form-label',
          where: describe(node),
          text: `Add a label to box ${blank[0]} in this form so people know what to type.`,
        });
      } else if (blank.length > 1) {
        tips.push({
          id,
          kind: 'form-label',
          where: describe(node),
          text: 'Add a label to each box in this form so people know what to type.',
        });
      }
    } else if (type === 'heading') {
      const level = Number(props.level) || 0;
      if (prevHeading > 0 && level > prevHeading + 1) {
        tips.push({
          id,
          kind: 'heading-level',
          where: describe(node),
          text: `Use Level ${prevHeading + 1} here: heading levels show what belongs under what, not how big the words are.`,
        });
      }
      if (level > 0) prevHeading = level;
    } else if (type === 'image') {
      if (!props.decorative && !String(props.alt || '').trim()) {
        tips.push({
          id,
          kind: 'image-alt',
          where: describe(node),
          text: 'Describe what this picture shows, or tick “Just decoration”.',
        });
      }
    }
  }
  return tips;
}
