// What the frame a made page is shown in may do. allow-same-origin lets Site Builder read the page and listen for clicks and keys in it;
// with no allow-scripts, nothing in the page can run.
// Safari, and every browser on an iPhone or iPad, goes further: with no allow-scripts it won't call Site Builder's own listeners
// either, so nothing on the page could be clicked (WebKit bug 218086). There the frame gets allow-scripts too, and the page's
// Content-Security-Policy (default-src 'none', first in its head) is what stops scripts, event attributes and javascript: links.
// Never use this for a frame without that policy.
export const pageSandbox = (vendor = globalThis.navigator?.vendor) => (vendor === 'Apple Computer, Inc.' ? 'allow-same-origin allow-scripts' : 'allow-same-origin');
