// MOCK-UP ONLY. Reading a Google Form's pre-filled link, and matching its questions to the fields of a Form part. No page and no network in here.
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

// -> { form, questions: [{ entry, typed }] }, or an error that says what to do next
export function readPrefilled(text) {
  let url; try { url = new URL(String(text).trim()); } catch { url = null; }
  if (!url) throw new Error('That isn’t a link. It should start with https://docs.google.com/forms/');
  if (url.hostname === 'forms.gle') throw new Error('That’s the form’s short link, for sending to people. It doesn’t say which question is which. Choose Pre-fill form instead (step 3).');
  if (url.hostname !== 'docs.google.com' || !url.pathname.startsWith('/forms/')) throw new Error('That isn’t a Google Forms link. It should start with https://docs.google.com/forms/');
  if (/\/prefill$/.test(url.pathname)) throw new Error('Nearly. That’s the address of the page where you fill in the answers. On that page, press Get link at the bottom, then Copy link.');
  if (/\/edit$/.test(url.pathname)) throw new Error('That’s the address for changing your form, so keep it to yourself. Choose Pre-fill form instead (step 3).');
  const form = /^\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)\/viewform$/.exec(url.pathname)?.[1];
  const questions = [];
  for (const [k, v] of url.searchParams) if (/^entry\.\d+$/.test(k) && !questions.some((q) => q.entry === k)) questions.push({ entry: k, typed: v.trim() });
  if (!form || !questions.length) throw new Error('That link has no answers in it. On the Pre-fill form page, type each question’s name as its answer, then press Get link and Copy link.');
  return { form, questions };
}
// One question for each field: by name first. An email question may only take an email address, so for an Email field that counts too.
export function matchFields(fields, questions) {
  const left = [...questions], take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
  const got = fields.map((f) => take((q) => same(q.typed, f.label)));
  fields.forEach((f, i) => { if (!got[i] && f.kind === 'email') got[i] = take((q) => /^\S+@\S+\.\S+$/.test(q.typed)); });
  return { entries: got.map((q) => q?.entry ?? ''), left };
}
// ---------- the ready-made form ----------
// A copy keeps the questions, so one list would do for everybody's copy. MADE-UP numbers: the real ones come from the real form, and
// whether a copy keeps them is still to be tested. The spare questions take whatever else the page asks.
export const READY = { form: 'OUR-READY-MADE-FORM', questions: ['Your name', 'Email', 'Message', ...Array.from({ length: 7 }, (x, i) => `Extra ${i + 1}`)].map((typed, i) => ({ entry: `entry.${9001 + i}`, typed })) };
export function fillReady(fields) {
  const { entries } = matchFields(fields.map((f) => ({ label: f.label })), READY.questions), free = READY.questions.slice(3).filter((q) => !entries.includes(q.entry));
  return entries.map((e) => e || free.shift()?.entry || '');
}
// The next spare question, for a field added later
export const nextEntry = ({ google, fields }) => { const q = google?.ready && google.questions.slice(3).find((x) => !fields.some((f) => f.entry === x.entry)); return q ? { entry: q.entry } : {}; };

// The form's ordinary link, the one for sending to people -> its id
export function readOrdinary(text) {
  let url; try { url = new URL(String(text).trim()); } catch { url = null; }
  if (!url || !/^https?:$/.test(url.protocol)) throw new Error('That isn’t a link yet. It should start with https://docs.google.com/forms/');
  if (url.hostname === 'forms.gle') throw new Error('Nearly! That’s the short link. In Google’s box, untick “Shorten URL”, then copy it again.');
  if (url.hostname !== 'docs.google.com' || !url.pathname.startsWith('/forms/')) throw new Error('That link goes somewhere else. Copy the one from your Google Form.');
  if (/\/(edit|prefill|copy|template\/preview)$/.test(url.pathname)) throw new Error('Nearly! That’s the page where you change the form. Press the link button at the top of it, and copy the link it gives you.');
  const form = /^\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)\/viewform$/.exec(url.pathname)?.[1];
  if (!form) throw new Error('That link looks cut short. Copy it again, all of it.');
  if (form === READY.form) throw new Error('That’s our form, not your copy. Go back a step and make your own copy first.');
  return form;
}
// Any link to a Google Form, for a button that opens it
export function readAnyForm(text) {
  if (/^https:\/\/forms\.gle\/[\w-]+$/.test(String(text).trim())) return String(text).trim();
  return `https://docs.google.com/forms/d/e/${readOrdinary(text)}/viewform`;
}
export const sendAddress = (form) => `https://docs.google.com/forms/d/e/${form}/formResponse`;
// Reading a saved file or a shared link: only ids of the right shape get in, so a file can't send answers anywhere but Google Forms.
export function cleanGoogle(raw) {
  if (raw === null) return null;
  if (raw?.page) { try { return { page: readAnyForm(raw.page) }; } catch { return undefined; } }
  if (!/^[\w-]{1,120}$/.test(raw?.form || '') || !Array.isArray(raw.questions)) return undefined;
  return { ...(raw.ready ? { ready: true } : {}), form: raw.form, questions: raw.questions.slice(0, 40).filter((q) => /^entry\.\d+$/.test(q?.entry || '')).map((q) => ({ entry: q.entry, typed: String(q.typed ?? '').slice(0, 200) })) };
}
export const cleanEntry = (f) => (/^entry\.\d+$/.test(f?.entry || '') ? { entry: f.entry } : {});
