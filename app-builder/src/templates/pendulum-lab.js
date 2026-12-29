import { pendulumLab } from '../samples.js';

// Upgraded Pendulum Lab (Wave 3): keeps every original widget name intact for embed.test.mjs,
// widens to Widescreen, enables the Charts extension, and adds a live Chart of length vs period.
export default {
  id: 'pendulum',
  title: 'Pendulum lab (Embed + Chart)',
  tier: 'embeds',
  blurb: 'Two-way Embed bridge: a custom HTML pendulum simulation sending readings into a Table and a live Period Chart.',
  tags: ['Embed', 'Charts', 'Tables'],
  make() {
    const p = pendulumLab();
    p.device = 'wide';
    p.phones = true;
    p.extensions = ['charts'];
    const scr = p.screens[0];
    scr.objects.push(
      { name: 'ChartHeading', kind: 'text', instanceVars: [], instances: [{ id: 'p_ch', x: 800, y: 52, w: 376, h: 28, text: 'Recorded period (s) by length (m)', visible: true, vars: {} }] },
      { name: 'PeriodChart', kind: 'chart', instanceVars: [], instances: [{ id: 'p_chart', x: 800, y: 88, w: 376, h: 490, text: '', visible: true, vars: {}, source: 'readings', chartType: 'bar', xField: 'length', yField: 'period' }] },
    );
    return p;
  },
};
