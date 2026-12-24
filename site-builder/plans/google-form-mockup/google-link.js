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
export const sendAddress = (form) => `https://docs.google.com/forms/d/e/${form}/formResponse`;
// Reading a saved file or a shared link: only ids of the right shape get in, so a file can't send answers anywhere but Google Forms.
export function cleanGoogle(raw) {
  if (raw === null) return null;
  if (!/^[\w-]{1,120}$/.test(raw?.form || '') || !Array.isArray(raw.questions)) return undefined;
  return { form: raw.form, questions: raw.questions.slice(0, 40).filter((q) => /^entry\.\d+$/.test(q?.entry || '')).map((q) => ({ entry: q.entry, typed: String(q.typed ?? '').slice(0, 200) })) };
}
export const cleanEntry = (f) => (/^entry\.\d+$/.test(f?.entry || '') ? { entry: f.entry } : {});
