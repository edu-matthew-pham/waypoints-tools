// Named, plain messages. Shared by the app player and the site editor.
export const MAX_TEXT = 1000;
export const NAME = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
export const RESERVED = new Set(['text','x','y','w','h','visible','page','sends','listens']);
export function messageNames(s) {
  return [...new Set(String(s ?? '').split(/[\s,;]+/).filter(n => NAME.test(n) && !RESERVED.has(n)))];
}
export function plainValue(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string' && v.length <= MAX_TEXT) return v;
}
export function cleanChoices(values) {
  return [...new Set((Array.isArray(values) ? values : []).filter(v => typeof v === 'string' && v.length && v.length <= MAX_TEXT))].slice(0,30);
}
export function cleanMessages(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const names = v => messageNames(Array.isArray(v) ? v.join(',') : typeof v === 'string' ? v : '');
  const sends = names(raw.sends), listens = names(raw.listens);
  const choices = Object.fromEntries([...new Set([...sends,...listens])].flatMap(n => {
    const list = cleanChoices(Object.hasOwn(raw.choices || {},n) ? raw.choices[n] : []);
    return list.length ? [[n,list]] : [];
  }));
  return { sends, listens, choices };
}
export function hasWebPageConflict(project) {
  return project.groups?.some(g => g.name === 'WebPage') || project.screens?.some(s => s.objects?.some(o => o.name === 'WebPage'));
}
export function messageFacts(project) {
  const messages = !hasWebPageConflict(project) && cleanMessages(project.webPage);
  return messages ? { messages } : {};
}
export function readPageMessage(data,names,choices = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || !names.includes(data.name)) return null;
  const value = plainValue(data.value), allowed = Object.hasOwn(choices,data.name) ? choices[data.name] : [];
  return value === undefined || (allowed?.length && !allowed.includes(String(value))) ? null : { name:data.name,value };
}
export function rateLimit(max = 20, now = () => Date.now()) {
  const times = [];
  return () => {
    const t = now();
    while (times.length && times[0] <= t - 1000) times.shift();
    if (times.length >= max) return false;
    times.push(t); return true;
  };
}
