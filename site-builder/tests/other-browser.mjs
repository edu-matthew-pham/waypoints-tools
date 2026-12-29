// Runs the ordinary browser tests in another engine: BROWSER=webkit node --import ./tests/other-browser.mjs --test tests/browser/*.test.mjs
// Each test asks Playwright for Chromium; this hands it the browser named in BROWSER instead.
import { chromium, firefox, webkit } from 'playwright';

const other = { firefox, webkit }[process.env.BROWSER];
const allowed = (names) => names.filter((n) => !n.startsWith('clipboard'));
if (other) {
  chromium.launch = async ({ executablePath, args, ...options } = {}) => {
    const browser = await other.launch(options), fresh = browser.newContext.bind(browser);
    browser.newContext = async ({ permissions, ...rest } = {}) => {
      const ctx = await fresh({ ...rest, ...(permissions ? { permissions: allowed(permissions) } : {}) });
      const grant = ctx.grantPermissions.bind(ctx);
      ctx.grantPermissions = (names, o) => grant(allowed(names), o);
      // only Chromium lets a test read what was copied, so the others get a pretend clipboard
      await ctx.addInitScript(() => { let kept = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { kept = String(t); }, readText: async () => kept } }); });
      return ctx;
    };
    return browser;
  };
}
