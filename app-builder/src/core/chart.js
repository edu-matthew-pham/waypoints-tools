// A Chart as an SVG, in words, so the screen and a printed page draw the same one. No DOM.
// p: the Chart's settings. rows, fields: what it shows
export function chartSvg(p, rows, fields) {
  const xF = p.xField || fields[0] || '';
  const yF = p.yField || fields.find((f) => f !== xF && rows.some((r) => typeof r?.[f] === 'number')) || fields[1] || fields[0] || '';
  const pts = rows.map((r, i) => ({ label: String(r?.[xF] ?? (i + 1)), val: Math.max(0, Number(r?.[yF]) || 0), blank: r?.[yF] === null }));
  const max = Math.max(1, ...pts.map((d) => d.val));
  const palette = ['#2f6fdd', '#16a34a', '#f59e0b', '#e11d48', '#8b5cf6', '#0ea5e9', '#ec4899'];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = 400, H = 220, padL = 36, padB = 30, padT = 14, padR = 14, cw = W - padL - padR, ch = H - padT - padB;
  let body = '';
  if (p.chartType === 'pie') {
    const sum = pts.reduce((a, d) => a + d.val, 0) || 1;
    let ang = -Math.PI / 2;
    const cx = 130, cy = H / 2, r = 82;
    pts.forEach((d, i) => {
      const slice = (d.val / sum) * Math.PI * 2;
      const x1 = cx + r * Math.cos(ang), y1 = cy + r * Math.sin(ang);
      ang += slice;
      const x2 = cx + r * Math.cos(ang), y2 = cy + r * Math.sin(ang);
      const col = palette[i % palette.length];
      if (pts.length === 1) body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;
      else body += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${slice > Math.PI ? 1 : 0},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${col}"/>`;
      body += `<rect x="236" y="${22 + i * 20}" width="10" height="10" rx="2" fill="${col}"/><text x="252" y="${31 + i * 20}" font-size="11" fill="currentColor">${esc(d.label)}${d.blank ? '' : ` (${d.val})`}</text>`;
    });
  } else if (p.chartType === 'line') {
    const step = pts.length > 1 ? cw / (pts.length - 1) : 0;
    const coords = pts.map((d, i) => [padL + i * step, padT + ch - (d.val / max) * ch]);
    body += `<line x1="${padL}" y1="${padT + ch}" x2="${W - padR}" y2="${padT + ch}" stroke="currentColor" stroke-opacity=".25"/>`;
    const runs = [[]]; // a blank leaves a gap in the line
    coords.forEach(([x, y], i) => { if (pts[i].blank) runs.push([]); else runs.at(-1).push(`${x.toFixed(1)},${y.toFixed(1)}`); });
    for (const run of runs) if (run.length) body += `<polyline fill="none" stroke="${palette[0]}" stroke-width="3" stroke-linejoin="round" points="${run.join(' ')}"/>`;
    coords.forEach(([x, y], i) => {
      if (!pts[i].blank) body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${palette[0]}"/>`;
      body += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor">${esc(pts[i].label.slice(0, 10))}</text>`;
    });
  } else {
    const gap = 8, bw = Math.max(8, (cw - gap * (pts.length + 1)) / pts.length);
    body += `<line x1="${padL}" y1="${padT + ch}" x2="${W - padR}" y2="${padT + ch}" stroke="currentColor" stroke-opacity=".25"/>`;
    pts.forEach((d, i) => {
      const bh = (d.val / max) * ch, x = padL + gap + i * (bw + gap), y = padT + ch - bh;
      body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${palette[i % palette.length]}"/>`;
      body += `<text x="${(x + bw / 2).toFixed(1)}" y="${Math.max(12, y - 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="currentColor">${d.blank ? '' : d.val}</text>`;
      body += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor">${esc(d.label.slice(0, 10))}</text>`;
    });
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
