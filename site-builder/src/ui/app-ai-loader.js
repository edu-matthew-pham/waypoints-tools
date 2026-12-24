// Lazy loaders for the combined site + app AI window:
// - app-ai.js?v=<VERSION>: App Builder's prompt, Event Text reader and tryApp checker (only loaded when needed)
// - ../app-builder/app-player.js: live playable app iframe inside the AI window before "Make the site"
import { VERSION } from '../version.js';

let aiPromise = null;
let playerPromise = null;

export function loadAppAi() {
  if (window.__siteBuilderAppAi) return Promise.resolve(window.__siteBuilderAppAi);
  if (aiPromise) return aiPromise;
  aiPromise = new Promise((resolve, reject) => {
    const src = new URL(`./app-ai.js?v=${encodeURIComponent(VERSION)}`, location.href).href;
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => {
      if (window.__siteBuilderAppAi) resolve(window.__siteBuilderAppAi);
      else { aiPromise = null; reject(new Error('Couldn’t start the app reader.')); }
    };
    s.onerror = () => {
      s.remove();
      aiPromise = null;
      reject(new Error('Include an app needs the web version of Site Builder, or app-ai.js beside this file.'));
    };
    document.head.append(s);
  });
  return aiPromise;
}

export function loadAppPlayer() {
  if (playerPromise) return playerPromise;
  playerPromise = fetch(new URL('../app-builder/app-player.js', location.href), { cache: 'no-cache' })
    .then((r) => (r.ok ? r.text() : ''))
    .catch(() => '');
  return playerPromise;
}
