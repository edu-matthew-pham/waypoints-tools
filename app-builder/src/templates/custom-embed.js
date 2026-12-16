import { readEventText } from '../core/event-text-read.js';

const utf8DataUrl = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return 'data:text/html;charset=utf-8;base64,' + btoa(bin);
};

// Visual custom widget (~35 lines): an SVG speedometer gauge listening for `value` and `max`.
export const GAUGE_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
body{margin:0;display:grid;place-items:center;height:100vh;background:#f8fafc;font:600 18px system-ui,sans-serif;color:#1e293b}
svg{width:92%;max-width:360px}
</style></head><body>
<svg viewBox="0 0 220 130" aria-label="Gauge">
  <path d="M25 110 A85 85 0 0 1 195 110" fill="none" stroke="#e2e8f0" stroke-width="16" stroke-linecap="round"/>
  <path id="arc" d="M25 110 A85 85 0 0 1 195 110" fill="none" stroke="#2f6fdd" stroke-width="16" stroke-linecap="round" stroke-dasharray="267" stroke-dashoffset="133"/>
  <text id="val" x="110" y="96" text-anchor="middle" font-size="30" fill="#0f172a">50</text>
  <text id="lbl" x="110" y="118" text-anchor="middle" font-size="12" fill="#64748b">of 100</text>
</svg>
<script>
let val = 50, max = 100;
function draw() {
  const pct = Math.max(0, Math.min(1, max > 0 ? val / max : 0));
  const arc = document.getElementById('arc');
  arc.style.strokeDashoffset = String(267 * (1 - pct));
  arc.style.stroke = pct > 0.8 ? '#e5484d' : pct > 0.5 ? '#f59e0b' : '#2fa36b';
  document.getElementById('val').textContent = Math.round(val);
  document.getElementById('lbl').textContent = 'of ' + max;
}
addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.name === 'value' && typeof d.value === 'number') { val = d.value; draw(); }
  if (d.name === 'max' && typeof d.value === 'number' && d.value > 0) { max = d.value; draw(); }
});
draw();
<\/script></body></html>`;

// Headless JS helper (~25 lines): prime factorisation via postMessage (`number` -> `factors`, `isPrime`).
export const FACTORS_HTML = `<!doctype html>
<html><head><meta charset="utf-8"></head><body><script>
const send = (name, value) => parent.postMessage({ name, value }, '*');
addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.name !== 'number') return;
  let n = Math.floor(Number(d.value));
  if (!Number.isFinite(n) || n < 2 || n > 100000000) {
    send('factors', 'Enter a whole number from 2 to 100,000,000');
    send('isPrime', 'no');
    return;
  }
  const orig = n, out = [];
  for (let f = 2; f * f <= n; f++) {
    while (n % f === 0) { out.push(f); n /= f; }
  }
  if (n > 1) out.push(n);
  send('factors', out.join(' × '));
  send('isPrime', out.length === 1 && out[0] === orig ? 'yes' : 'no');
});
<\/script></body></html>`;

const TEXT = `# App Custom Widget & Headless Embed
- size: wide
- variable currentVal = 50

# Screen Showcase
- Title: text "Custom Widget & Headless Embed (Year 10 Pattern)"; x: 24; y: 16; width: 900; height: 36
- LeftHead: text "1. Visual Embed: Custom SVG Gauge (~35 lines of HTML/JS)"; x: 24; y: 70; width: 550; height: 28; colour: "#2f6fdd"
- Gauge: embed; x: 24; y: 106; width: 550; height: 290; page: "gauge"; listens: "value, max"
- ValLbl: text "Value: 50"; x: 24; y: 414; width: 140; height: 32
- ValSlider: slider; x: 170; y: 414; width: 404; height: 32; min: 0; max: 100; value: 50
- LowBtn: button "Low (20)"; x: 24; y: 468; width: 170; height: 44; colour: "#2fa36b"
- MidBtn: button "Mid (65)"; x: 214; y: 468; width: 170; height: 44; colour: "#f59e0b"
- MaxBtn: button "High (95)"; x: 404; y: 468; width: 170; height: 44; colour: "#e5484d"
- RightHead: text "2. Headless Embed: Prime Factor Helper (show box: no)"; x: 620; y: 70; width: 556; height: 28; colour: "#7c3aed"
- HelperNote: text "No iframe box on screen — the invisible Embed runs 25 lines of JS and replies with postMessage."; x: 620; y: 106; width: 556; height: 48
- NumInput: text input "360"; x: 620; y: 174; width: 340; height: 44
- FactorBtn: button "Factorise"; x: 976; y: 174; width: 200; height: 44; colour: "#7c3aed"
- ResultBox: box; x: 620; y: 242; width: 556; height: 154; colour: "#f1f5f9"
- FactorsText: text "Click Factorise to send a number to the headless Embed."; x: 644; y: 266; width: 508; height: 52
- PrimeText: text ""; x: 644; y: 330; width: 508; height: 40; colour: "#2f6fdd"
- MathHelper: embed; x: 620; y: 420; width: 200; height: 80; page: "factors"; sends: "factors, isPrime"; listens: "number"; show box: no

## Screen starts
- Send max = 100 to Gauge
- Send value = 50 to Gauge

## ValSlider moved
- currentVal = ValSlider.value
- ValLbl.text = "Value: {currentVal}"
- Send value = currentVal to Gauge

## LowBtn clicked
- ValSlider.value = 20
- ValLbl.text = "Value: 20"
- Send value = 20 to Gauge

## MidBtn clicked
- ValSlider.value = 65
- ValLbl.text = "Value: 65"
- Send value = 65 to Gauge

## MaxBtn clicked
- ValSlider.value = 95
- ValLbl.text = "Value: 95"
- Send value = 95 to Gauge

## FactorBtn clicked
- Send number = int(NumInput.text) to MathHelper

## Enter in NumInput
- Send number = int(NumInput.text) to MathHelper

## MathHelper sends factors
- FactorsText.text = "{NumInput.text} = {MathHelper.factors}"

## MathHelper sends isPrime
- PrimeText.text = if(MathHelper.isPrime == "yes", "Prime number!", "Composite number")
`;

export default {
  id: 'custom-embed',
  title: 'Custom Widget & Headless Embed',
  tier: 'advanced',
  blurb: 'Two tiny Embeds side by side: a visual 35-line SVG Gauge driven by a Slider, and an invisible headless JS Prime Factor helper.',
  tags: ['Embed', 'Headless JS', 'Slider'],
  make() {
    const parsed = readEventText(TEXT);
    if (parsed.errors.length) throw new Error(parsed.errors[0].message);
    parsed.project.pages = [
      { name: 'gauge', data: utf8DataUrl(GAUGE_HTML) },
      { name: 'factors', data: utf8DataUrl(FACTORS_HTML) },
    ];
    return parsed.project;
  },
};
