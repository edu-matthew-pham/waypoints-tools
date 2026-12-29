// Update my site, in Safari's engine: the same tests as in Chromium
process.env.BROWSER = 'webkit';
await import('../browser/app-return.test.mjs');
