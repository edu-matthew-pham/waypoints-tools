// Sending a Form part's answers to the maker's own Google Form (plans/google-form-plan.md). No page and no network in here.
//
//   form.props.google = { form: '1FAIp…', questions: [{ entry: 'entry.123', asks: 'Your name' }] }   the boxes stay on the page
//   form.props.fields[0].entry = 'entry.123'     which question a box fills in. Left out: that box isn't sent
//   form.props.google = { page: 'https://forms.gle/…' }                                              a button that opens it
//   Without google, Send only pretends.
//
// Only an id is kept, never an address, so a file or a link can't send answers anywhere but Google Forms.
const FORMS = 'https://docs.google.com/forms/', ENTRY = /^entry\.\d{1,20}$/, ID = /^[\w-]{1,120}$/;
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const isEmail = (text) => /^\S+@\S+\.\S+$/.test(text);

export const viewAddress = (form) => `${FORMS}d/e/${form}/viewform`;
export const sendAddress = (form) => `${FORMS}d/e/${form}/formResponse`;
// Where people can see it, whichever way it's connected
export const googleAddress = (google) => google.page || viewAddress(google.form);
export const NOT_SENT = 'This form isn’t connected yet, so nothing was sent.';

// ---------- links people paste ----------
function readLink(text) {
  let url; try { url = new URL(String(text).trim()); } catch { url = null; }
  if (!url || !/^https?:$/.test(url.protocol)) throw new Error(`That isn’t a link yet. It should start with ${FORMS}`);
  if (url.hostname === 'forms.gle') return { short: true, url };
  if (url.hostname !== 'docs.google.com' || !url.pathname.startsWith('/forms/')) throw new Error(`That link goes somewhere else. It should start with ${FORMS}`);
  return { url, form: /^\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]{1,120})\/viewform$/.exec(url.pathname)?.[1] };
}
// The pre-filled link -> { form, questions: [{ entry, asks }] }, or an error that says what to do next
export function readPrefilled(text) {
  const { short, url, form } = readLink(text);
  if (short) throw new Error('That’s the form’s short link, for sending to people. It doesn’t say which question is which. Choose Pre-fill form instead (step 3).');
  if (/\/prefill$/.test(url.pathname)) throw new Error('Nearly. That’s the address of the page where you fill in the answers. On that page, press Get link at the bottom, then Copy link.');
  if (/\/edit$/.test(url.pathname)) throw new Error('That’s the address for changing your form, so keep it to yourself. Choose Pre-fill form instead (step 3).');
  const questions = [];
  for (const [entry, asks] of url.searchParams) if (ENTRY.test(entry) && !questions.some((q) => q.entry === entry)) questions.push({ entry, asks: asks.trim().slice(0, 200) });
  if (!form || !questions.length) throw new Error('That link has no answers in it. On the Pre-fill form page, type each question’s name as its answer, then press Get link and Copy link.');
  return { form, questions: questions.slice(0, 40) };
}
// Any link for sending to people, for a button that opens it
export function readAnyForm(text) {
  const { short, url, form } = readLink(text);
  if (short && /^\/[\w-]{1,60}$/.test(url.pathname)) return `https://forms.gle${url.pathname}`;
  if (/\/(edit|prefill|copy|template\/preview)$/.test(url.pathname)) throw new Error('Nearly. That’s the page where you change the form. Press the link button at the top of it, and copy the link it gives you.');
  if (!form) throw new Error('That link looks cut short. Copy it again, all of it.');
  return viewAddress(form);
}
// One question for each box, by name. An email question may only take an email address, so for an Email box that counts too
export function matchFields(fields, questions) {
  const left = [...questions], take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
  const got = fields.map((f) => take((q) => same(q.asks, f.label)));
  fields.forEach((f, i) => { if (!got[i] && f.kind === 'email') got[i] = take((q) => isEmail(q.asks)); });
  // Typing a question's own name isn't possible where Google wants a number or a choice, so an answer that fits counts
  fields.forEach((f, i) => { if (!got[i] && f.kind === 'choice') got[i] = take((q) => (f.options || []).some((o) => same(o, q.asks))); });
  fields.forEach((f, i) => { if (!got[i] && f.kind === 'number') got[i] = take((q) => /^-?\d+(\.\d+)?$/.test(q.asks)); });
  return got.map((q) => q?.entry ?? '');
}

// ---------- changing a form ----------
const FILL_IN = 'Fill in the form';
// google: what the links above gave, or null to send nowhere. entries: which question goes with each box
export function connect(props, google, entries = []) {
  if (google) props.google = google; else delete props.google;
  props.fields.forEach((f, i) => { if (google?.form && entries[i]) f.entry = entries[i]; else delete f.entry; });
  if (google?.page && (props.submit || 'Send') === 'Send') props.submit = FILL_IN; // it opens a form now, so “Send” would be wrong
  else if (!google?.page && props.submit === FILL_IN) props.submit = 'Send';
}

// ---------- in a site's text ----------
// One line under the form: @answers go to: <link>. The pre-filled link says which question is which, so the boxes stay; any
// other link makes a button. The names in it are the boxes' own, so it reads back the same
export function googleLink({ google, fields }) {
  if (google.page) return google.page;
  const link = (list) => `${viewAddress(google.form)}?usp=pp_url&${list.map(([entry, asks]) => `${entry}=${encodeURIComponent(asks).replace(/%20/g, '+')}`).join('&')}`;
  const sent = fields.filter((f) => f.entry).map((f) => [f.entry, String(f.label).replace(/\s*\n\s*/g, ' ').trim()]);
  const all = [...sent, ...google.questions.filter((q) => !fields.some((f) => f.entry === q.entry)).map((q) => [q.entry, q.asks])];
  // a box they chose not to send stays that way: leave out the questions that would match it
  const back = matchFields(fields, all.map(([entry, asks]) => ({ entry, asks })));
  return link(back.every((entry, i) => entry === (fields[i].entry || '')) ? all : sent);
}
// -> what connect() takes
export function readGoogleLink(text, fields) {
  const link = String(text).trim().replace(/^<(.*)>$/, '$1');
  if (!/[?&]entry\.\d/.test(link)) return { google: { page: readAnyForm(link) }, entries: [] };
  const google = readPrefilled(link);
  return { google, entries: matchFields(fields, google.questions) };
}

// ---------- a saved file or a shared link ----------
export function cleanGoogle(raw, fields) {
  if (raw?.page) { try { return { page: readAnyForm(raw.page) }; } catch { return null; } }
  if (!ID.test(raw?.form || '') || !Array.isArray(raw.questions)) return null;
  const questions = raw.questions.filter((q) => ENTRY.test(q?.entry || '')).slice(0, 40).map((q) => ({ entry: q.entry, asks: String(q.asks ?? '').slice(0, 200) }));
  for (const { entry } of fields) if (entry && !questions.some((q) => q.entry === entry)) questions.push({ entry, asks: '' });
  return { form: raw.form, questions };
}
export const cleanEntry = (f) => (ENTRY.test(f?.entry || '') ? { entry: f.entry } : {});

// A made-up answer for each box, to see if it arrives -> [[entry, words]]
const madeUp = (f) => ({ email: 'test@example.com', number: '1', choice: f.options?.[0] })[f.kind] || 'Test from my site';
export const testAnswers = (fields) => fields.filter((f) => f.entry).map((f) => [f.entry, madeUp(f)]);
// The forms on a site that send to someone's Google Form
export const connectedForms = (project, walk) => project.pages.flatMap((p) => [...walk(p)]).map((f) => f.node).filter((n) => n.type === 'form' && n.props.google);
