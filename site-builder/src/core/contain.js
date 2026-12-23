// Keeps a mistake in a Custom HTML block inside that block. Browsers don't know where a block ends: a <style> with no </style>
// takes the rest of the page with it, and a spare </div> closes something the builder made.
//   contain(html) -> { html, changed }
// HTML with nothing to escape comes back exactly as typed. Otherwise the missing endings are put in, and closing tags with
// nothing to close are left out, each with a comment saying so. What the student typed, in the settings, never changes.
// (Pages typed by hand don't use this: seeing what a mistake does to the page is part of the lesson there.)
import { checkHtml } from './check.js';

const set = (s) => new Set(s.split(' '));
const VOID = set('area base basefont bgsound br col embed frame hr image img input keygen link meta param source track wbr');
const RAW = set('script style textarea title xmp iframe noembed noframes noscript'); // nothing inside is a tag until their own end
const OPTIONAL = set('p li dt dd option optgroup rp rt td th tr tbody thead tfoot colgroup caption'); // HTML lets these be left open
const NEVER = set('plaintext frameset html head body'); // these change the whole page, and one can't be closed at all
const SAME_LINE = set('a abbr b big button cite code em font h1 h2 h3 h4 h5 h6 i kbd label li mark nobr option p q s small span strike strong sub summary sup td textarea th title tt u');
const STYLING = set('a b big code em font i nobr s small strike strong tt u'); // these carry on past the end of what they're in
const HOLDS = set('applet article aside blockquote button caption center dd details dir dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup li listing main marquee menu nav object ol pre search section select summary table tbody td template tfoot th thead tr ul'); // a list item inside one is its own
const LEAVES_DRAWING = set('b big blockquote br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 hr i img li listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var'); // ordinary tags that end an <svg> they're put in
const plain = (name) => name.replace(/[^a-z0-9]+/g, '-').slice(0, 30);

// From just after a tag's name to its end: { end, add } (add: what's missing, if the text runs out first)
function tagEnd(s, i) {
  for (;;) {
    while (/[\s/]/.test(s[i] || '')) i++;
    if (i >= s.length) return { end: i, add: '>' };
    if (s[i] === '>') return { end: i + 1, add: '' };
    i++; while (i < s.length && !/[\s/>=]/.test(s[i])) i++; // an attribute's name (which can start with =)
    while (/\s/.test(s[i] || '')) i++;
    if (s[i] !== '=') continue;
    i++; while (/\s/.test(s[i] || '')) i++;
    const q = s[i];
    if (q === '"' || q === "'") { const to = s.indexOf(q, i + 1); if (to < 0) return { end: s.length, add: q + '>' }; i = to + 1; } else while (i < s.length && !/[\s>]/.test(s[i])) i++;
  }
}

export function contain(typed) {
  const s = String(typed ?? ''), open = []; let out = '', i = 0, changed = false;
  const foreign = () => Math.max(open.lastIndexOf('svg'), open.lastIndexOf('math')) > Math.max(...['foreignobject', 'desc', 'title', 'mi', 'mo', 'mn', 'ms', 'mtext', 'annotation-xml'].map((n) => open.lastIndexOf(n))); // drawings have their own rules: a <style> or <title> there is an ordinary tag
  const note = (text) => { changed = true; return ` <!-- ${text} -->`; };
  const close = (name) => { out += OPTIONAL.has(name) ? `</${name}>` : `${SAME_LINE.has(name) ? '' : '\n'}</${name}>${note(`added by Site Builder: this ${plain(name)} wasn’t closed`)}`; };
  while (i < s.length) {
    const lt = s.indexOf('<', i); if (lt < 0) { out += s.slice(i); break; }
    out += s.slice(i, lt); i = lt;
    if (s.startsWith('<!--', i)) {
      const quick = /^<!--(-?>)/.exec(s.slice(i, i + 6)), re = /--!?>/g; re.lastIndex = i + 4; const m = !quick && re.exec(s), end = quick ? i + quick[0].length : m ? m.index + m[0].length : -1;
      if (end < 0) { out += s.slice(i) + ' -->' + note('added by Site Builder: this comment wasn’t closed'); i = s.length; } else { out += s.slice(i, end); i = end; }
      continue;
    }
    if (/^<(?:[!?]|\/(?![a-z]))/i.test(s.slice(i, i + 3))) { // <! or </ and no name: a browser hides it, up to the next >
      const end = s.indexOf('>', i); if (end < 0) { out += '&lt;'; changed = true; i++; } else { out += s.slice(i, end + 1); i = end + 1; }
      continue;
    }
    const m = /^<(\/?)([a-z][^\s/>]*)/i.exec(s.slice(i, i + 200)); if (!m) { out += '<'; i++; continue; }
    const name = m[2].toLowerCase(), { end, add } = tagEnd(s, i + m[0].length), tag = s.slice(i, end) + add; i = end;
    if (NEVER.has(name)) { out += note(`left out by Site Builder: ${m[1] ? 'the end of ' : ''}${name} can’t be used in a block`).trim(); continue; }
    if (m[1]) {
      const at = open.lastIndexOf(name);
      if (at < 0) { if (name === 'p' || name === 'br') out += tag; else out += note(`left out by Site Builder: an extra closing ${plain(name)}`).trim(); if (add) changed = true; continue; }
      while (open.length > at + 1) { const inner = open.pop(); if (OPTIONAL.has(inner)) { if (changed) close(inner); } else close(inner); }
      open.pop(); out += tag; if (add) changed = true; continue;
    }
    if (foreign() && LEAVES_DRAWING.has(name)) open.length = Math.max(open.lastIndexOf('svg'), open.lastIndexOf('math'));
    if (!foreign() && /^(li|dt|dd)$/.test(name)) { // a new list item ends the one before, and whatever was still open in it
      let at = open.length - 1; const ends = name === 'li' ? ['li'] : ['dt', 'dd']; while (at >= 0 && !ends.includes(open[at]) && !HOLDS.has(open[at])) at--;
      if (at >= 0 && ends.includes(open[at])) { const left = open.splice(at); open.push(...left.filter((n) => STYLING.has(n))); }
    }
    if (name === 'select' && open.includes('select')) { open.length = open.lastIndexOf('select'); out += tag; if (add) changed = true; continue; } // one inside another only ends the first
    out += tag + (add && !RAW.has(name) ? note('added by Site Builder: this tag wasn’t finished') : '');
    if (VOID.has(name) || (foreign() && tag.endsWith('/>'))) continue;
    if (RAW.has(name) && !foreign()) {
      const re = new RegExp(`</${name}(?=[\\s/>]|$)`, 'gi'); re.lastIndex = i; const e = re.exec(s), inside = s.slice(i, e ? e.index : s.length);
      if (name === 'noscript') { const kept = contain(inside); out += kept.html; changed ||= kept.changed; } else out += inside; // tags in there count for visitors with scripts off
      i = e ? e.index : s.length;
      if (name === 'script' && inside.lastIndexOf('<!--') > inside.lastIndexOf('-->')) { out += '-->'; changed = true; } // or its end isn't seen
    }
    open.push(name);
  }
  while (open.length) { const name = open.pop(); if (!OPTIONAL.has(name)) close(name); else if (changed || open.some((n) => !OPTIONAL.has(n))) out += `</${name}>`; }
  return changed ? { html: out, changed } : { html: s, changed };
}

// What to say beside a block: its likely mistakes, and always something if part of it had to be put right
export function blockChecks(html, uploads, sounds, webMode, link) {
  const found = checkHtml(html || '', link, uploads, sounds, webMode);
  return found.length || !contain(html).changed ? found : [{ line: 1, text: 'Something in here isn’t finished. Site Builder kept it inside this block: look for its note in the Code tab.' }];
}
