// Check in (2.7.10, 22 Dec 2026): a guided tutorial hands the student to My progress (tools/progress, its README has
// the link contract) with the tutorial already filled in: the lesson, its unit (from the tutorials list, so the stop is
// the same one the lesson page's own Check in opens), the "Now you can" lines and the steps already done. Nothing is
// sent anywhere: it all goes in the link's # part, and My progress saves nothing until the student does.
import { LESSON_BASE, parseTutorialList } from './tutorial.js';

// id: the tutorial's id (code/apps/practice-tracker for ?lesson=, a host/path for ?tutorial=). list: the tutorials
// list JSON, if it loaded (else the lesson is its own stop). finished: titles of the steps already done.
export function checkInContext({ id, title, goals = [], finished = [], list = null, from = null }) {
  const lessonLike = /^[\w-]+(\/[\w-]+)+$/.test(id || '');
  const key = lessonLike ? 'lesson:tutorials/' + id : 'lesson:' + String(id || 'app-builder');
  const lesson = { key, title: title || 'Tutorial', url: lessonLike ? LESSON_BASE + id + '/' : '' };
  let unit = { key: '', title: '' };
  if (lessonLike && list) {
    try {
      for (const c of parseTutorialList(list)) for (const g of c.groups) {
        if (g.unit && g.lessons.some((l) => l.slug === id)) unit = { key: `unit:tutorials/${c.path}/${g.unit}`, title: g.title || c.title };
      }
    } catch { /* an unreadable list: the lesson is its own stop */ }
  }
  const ctx = { v: 1, from: from || { name: 'App Builder', url: '' }, unit, lesson, finished: finished.slice(0, 12), aims: [] };
  if (goals.length) ctx.aims.push({ key: key + '#goals', text: title || 'This tutorial', ican: goals.slice(0, 6) });
  return ctx;
}
