// A pretend Google, for trying the page with nobody's real messages. Its sheet is laid out as Google's is.
const HEAD = ['Timestamp', 'Your name', 'Your email', 'Which class, and what day?', 'How many people?', 'Anything else?', 'Have you been before?'];
const PEOPLE = [
  ['Priya', 'priya@example.com', 'First bowl, Saturday 16 January', '2', 'Is there parking?', 'No'],
  ['Jo', 'jo@example.com', 'Family clay, Saturday 9 January', '3', 'My son is 6, is that OK?', 'Yes'],
  ['Marcus', 'marcus@example.com', 'Hand building, Thursday 7 January', '1', '', 'No'],
  ['Lin', 'lin@example.com', 'First bowl, Saturday 16 January', '4', 'It’s for a birthday, so could we bring a cake?', 'No'],
  ['Asha', 'asha@example.com', 'Family clay, Saturday 9 January', '2', 'We’re both left-handed', 'Yes'],
];
const KEY = 'form-messages.pretend';
const load = () => JSON.parse(localStorage.getItem(KEY) || 'null') ?? PEOPLE.slice(0, 2).map((p, i) => [`28/12/2026 ${10 + i * 4}:15:22`, ...p]);
const cell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export const ready = async () => {};
export const signIn = async () => {};
export const pickSheet = async () => ({ id: 'pretend', name: 'Pottery messages (pretend)' });
export const readSheet = async () => [HEAD, ...load()].map((l) => l.map(cell).join(',')).join('\n');
// Someone fills in the website's form → their name
export function send() {
  const rows = load(), p = PEOPLE[rows.length % PEOPLE.length], d = new Date(), two = (n) => String(n).padStart(2, '0');
  rows.push([`${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${d.getHours()}:${two(d.getMinutes())}:${two(d.getSeconds())}`, ...p]);
  localStorage.setItem(KEY, JSON.stringify(rows));
  return p[0];
}
