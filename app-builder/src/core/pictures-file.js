// Many pictures as one PDF, a page each with its name above it. Every AI chat takes a PDF, and it's one file to attach.
// Only JPEGs go in, as they are, so there's no library. No DOM.
const latin = (s) => Uint8Array.from(String(s), (c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63));
const W = 595, BAND = 30, EDGE = 18; // an A4 page's width in points; the space above the picture for its name

// pages: [{ name, jpeg: Uint8Array, w, h }] -> Uint8Array
export function picturesPdf(pages) {
  const parts = [], at = [];
  let size = 0;
  const put = (x) => { const b = typeof x === 'string' ? latin(x) : x; parts.push(b); size += b.length; };
  const obj = (n, write) => { at[n] = size; put(`${n} 0 obj\n`); write(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const page = (i) => 4 + i * 3;
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((p, i) => `${page(i)} 0 R`).join(' ')}] >>`));
  obj(3, () => put('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
  pages.forEach((p, i) => {
    const n = page(i), w = W - EDGE * 2, h = Math.round(w * p.h / p.w), tall = h + BAND + EDGE;
    const words = String(p.name).replace(/[\\()]/g, '\\$&').replace(/[\r\n]+/g, ' ');
    const draw = latin(`BT /F1 14 Tf ${EDGE} ${tall - 21} Td (${words}) Tj ET\nq ${w} 0 0 ${h} ${EDGE} ${EDGE} cm /P Do Q`);
    obj(n, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${tall}] /Contents ${n + 1} 0 R /Resources << /Font << /F1 3 0 R >> /XObject << /P ${n + 2} 0 R >> >> >>`));
    obj(n + 1, () => { put(`<< /Length ${draw.length} >>\nstream\n`); put(draw); put('\nendstream'); });
    obj(n + 2, () => { put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`); put(p.jpeg); put('\nendstream'); });
  });
  const last = 3 + pages.length * 3, start = size;
  put(`xref\n0 ${last + 1}\n0000000000 65535 f \n`);
  for (let n = 1; n <= last; n++) put(`${String(at[n]).padStart(10, '0')} 00000 n \n`);
  put(`trailer\n<< /Size ${last + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
}
