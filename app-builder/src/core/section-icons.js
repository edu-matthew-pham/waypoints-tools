// Small line icons for the guide's side menu and section headings (14 Dec 2026), also on the purpose chips in the
// Add condition / Add action menus (20 Dec 2026): one colour (currentColor, so they follow
// light and dark mode), drawn on a 24-unit grid like the "How coding ideas build" drawings, not emoji. Keyed by
// section id in guide-src/guide.yml (start and read are the page's own); a section without one gets none.
export const SECTION_ICONS = {
  start: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
  ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15v5M16.5 17.5h5"/>',
  read: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  happen: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
  screen: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/><path d="M9 7h6M9 10.5h4"/>',
  remember: '<path d="M4 8h16v12H4z"/><path d="M3 4.5h18V8H3z"/><path d="M10 12h4"/>',
  decide: '<path d="M12 21v-7"/><path d="M12 14 6 6.5"/><path d="M12 14l6-7.5"/><path d="M5 11V5.5h5.5"/><path d="M19 11V5.5h-5.5"/>',
  lists: '<circle cx="5" cy="6" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="18" r="1.2" fill="currentColor"/><path d="M9 6h11M9 12h11M9 18h11"/>',
  tables: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 15h18M10 4v16"/>',
  repeat: '<path d="M4 11a8 8 0 0 1 14-4.5L20 9"/><path d="M20 4v5h-5"/><path d="M20 13a8 8 0 0 1-14 4.5L4 15"/><path d="M4 20v-5h5"/>',
  media: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.8"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
  functions: '<path d="M8.5 3C5 3 6.5 10 3.5 12c3 2 1.5 9 5 9"/><path d="M15.5 3c3.5 0 2 7 5 9-3 2-1.5 9-5 9"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  screens: '<rect x="2.5" y="5" width="11" height="14" rx="2"/><rect x="10.5" y="3" width="11" height="14" rx="2"/><path d="M15 21h5m-2-2 2 2-2 2"/>',
  features: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
};

/** One icon as an inline SVG string (empty if the id has none). */
export const sectionIcon = (id, size = 18, cls = 'wpt-et-ic') => (SECTION_ICONS[id] ? `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${SECTION_ICONS[id]}</svg>` : '');
