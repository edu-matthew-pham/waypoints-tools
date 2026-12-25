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

- event text: 3
- size: wide
- variable currentVal = 50

# Function SetGauge(val)
- currentVal = val
- ValSlider.value = val
- ValLbl.text = "Value: {val}"
- Send to Gauge: param value = val

# Function RunFactor()
- Send to MathHelper: param number = int(NumInput.text)

# Screen Showcase
- Title: text "Custom Widget & Headless Embed (Year 10 Pattern)"; x: 24; y: 16; width: 900; height: 36
- MainRow: container; x: 24; y: 68; width: 1152; height: 470; layout: "row"; gap: 36; padding: 0; border: no
- LeftCol: container; width: 556; height: 470; layout: "column"; gap: 14; padding: 0; border: no; in: MainRow; fill: yes
- LeftHead: text "1. Visual Embed: Custom SVG Gauge (~35 lines of HTML/JS)"; width: 556; height: 28; colour: "#2f6fdd"; in: LeftCol
- Gauge: embed; width: 556; height: 290; page: "gauge"; listens: "value, max"; in: LeftCol
- SliderRow: container; width: 556; height: 34; layout: "row"; gap: 12; padding: 0; align: center; border: no; in: LeftCol
- ValLbl: text "Value: 50"; width: 120; height: 30; in: SliderRow
- ValSlider: slider; width: 420; height: 32; min: 0; max: 100; value: 50; in: SliderRow; fill: yes
- PresetRow: container; width: 556; height: 44; layout: "row"; gap: 14; padding: 0; border: no; in: LeftCol
- LowBtn: button "Low (20)"; width: 170; height: 44; colour: "#2fa36b"; in: PresetRow; fill: yes
- MidBtn: button "Mid (65)"; width: 170; height: 44; colour: "#f59e0b"; in: PresetRow; fill: yes
- MaxBtn: button "High (95)"; width: 170; height: 44; colour: "#e5484d"; in: PresetRow; fill: yes
- RightCol: container; width: 556; height: 470; layout: "column"; gap: 14; padding: 0; border: no; in: MainRow; fill: yes
- RightHead: text "2. Headless Embed: Prime Factor Helper (show box: no)"; width: 556; height: 28; colour: "#7c3aed"; in: RightCol
- HelperNote: text "No iframe box on screen — the invisible Embed runs 25 lines of JS and replies with postMessage."; width: 556; height: 48; in: RightCol
- FactorRow: container; width: 556; height: 44; layout: "row"; gap: 14; padding: 0; border: no; in: RightCol
- NumInput: text input "360"; width: 340; height: 44; in: FactorRow; fill: yes
- FactorBtn: button "Factorise"; width: 200; height: 44; colour: "#7c3aed"; in: FactorRow
- ResultPanel: container; width: 556; height: 154; layout: "column"; gap: 10; padding: 20; colour: "#f1f5f9"; in: RightCol
- FactorsText: text "Click Factorise to send a number to the headless Embed."; width: 512; height: 52; in: ResultPanel
- PrimeText: text ""; width: 512; height: 40; colour: "#2f6fdd"; in: ResultPanel
- MathHelper: embed; x: 620; y: 550; width: 200; height: 80; page: "factors"; sends: "factors, isPrime"; listens: "number"; show box: no

## Screen starts
- Send to Gauge: param max = 100
- Send to Gauge: param value = 50

## ValSlider moved
- currentVal = ValSlider.value
- ValLbl.text = "Value: {currentVal}"
- Send to Gauge: param value = currentVal

## LowBtn clicked
- SetGauge(val = 20)

## MidBtn clicked
- SetGauge(val = 65)

## MaxBtn clicked
- SetGauge(val = 95)

## FactorBtn clicked
- RunFactor()

## NumInput submitted
- RunFactor()

## MathHelper sends param factors
- FactorsText.text = "{NumInput.text} = {MathHelper.factors}"

## MathHelper sends param isPrime
- PrimeText.text = if(MathHelper.isPrime == "yes", "Prime number!", "Composite number")
`;

export default {
  id: 'custom-embed',
  title: 'Custom Widget & Headless Embed',
  tier: 'advanced',
  blurb: 'Two tiny Embeds side by side: a visual 35-line SVG Gauge driven by a Slider, and an invisible headless JS Prime Factor helper.',
  tags: ['Embed', 'Headless JS', 'Container', 'Slider'],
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
