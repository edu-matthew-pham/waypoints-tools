// The parts every built page has: the navbar, and a footer if it's ticked as "the same on every page". Each is kept once, as
// project.navbar and project.footer. While a site is open, every built page's children hold that very same object (first and
// last), so picking, editing and drawing it need nothing special, and a change made on one page is a change on them all.
// Files hold it once (tree.js, packed). HTML typed by hand never gets one: writing a menu is the point there.
import { copyNodes, isShared, linkShared } from './tree.js';
import { isWritten } from './generate.js';

// Before a change: what the page being changed has. Give it to settle() afterwards.
export const sharedBefore = (page) => ({ page, navbar: page.children.find((n) => n.type === 'navbar') || null, footer: page.children.find((n) => n.type === 'footer' && isShared(n)) || null });

// After a change on one page: work out what it means for the others, then give every page the shared parts again
export function settle(project, { page, navbar, footer }) {
  if (project.pages.includes(page) && !isWritten(page)) {
    const nav = page.children.find((n) => n.type === 'navbar'), foot = page.children.find((n) => n.type === 'footer' && isShared(n));
    if (nav && nav !== project.navbar) project.navbar = nav; // added
    else if (!nav && navbar) project.navbar = null; // deleted, so it's gone from every page
    if (foot && foot !== project.footer) { // ticked: it takes the place of each page's own last footer
      project.footer = foot;
      for (const p of project.pages) if (p !== page && p.children.at(-1)?.type === 'footer') p.children.pop();
    } else if (!foot && footer) {
      project.footer = null;
      if (page.children.includes(footer)) { // unticked: every page keeps one of its own
        for (const p of project.pages) if (p !== page && !isWritten(p)) p.children = [...p.children.filter((n) => n !== footer), ...copyNodes([footer])];
      } else for (const p of project.pages) p.children = p.children.filter((n) => n !== footer);
    }
  }
  return linkShared(project);
}
// How many other pages have a footer of their own that ticking would take the place of
export const footersReplaced = (project, page) => project.pages.filter((p) => p !== page && p.children.at(-1)?.type === 'footer').length;
