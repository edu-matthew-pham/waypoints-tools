// Runs the ordinary browser tests in another engine: BROWSER=webkit node --import ./tests/other-browser.mjs --test tests/browser/*.test.mjs
// Each test asks Playwright for Chromium; this hands it the browser named in BROWSER instead.
import { chromium, firefox, webkit } from 'playwright';

const other = { firefox, webkit }[process.env.BROWSER];
if (other) chromium.launch = ({ executablePath, args, ...options } = {}) => other.launch(options);
