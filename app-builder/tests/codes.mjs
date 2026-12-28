// Pictures of codes for the tests: { w, h, data }, black on white, four numbers a pixel
const blank = (w, h) => ({ w, h, data: new Uint8ClampedArray(w * h * 4).fill(255) });
const dark = (pic, x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) for (let k = 0; k < 3; k++) pic.data[(b * pic.w + a) * 4 + k] = 0; };
export function raster({ n, path }, size) {
  const pic = blank((n + 8) * size, (n + 8) * size);
  for (const [, x, y, w] of path.matchAll(/M(\d+) (\d+)h(\d+)/g)) dark(pic, (+x + 4) * size, (+y + 4) * size, w * size, size);
  return pic;
}
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], SIDES = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
export function ean13(digits, bar = 3, h = 120) {
  const R = L.map((s) => [...s].map((b) => 1 - b).join('')), G = R.map((s) => [...s].reverse().join('')), d = [...digits].map(Number);
  const bits = '101' + d.slice(1, 7).map((n, i) => (SIDES[d[0]][i] === 'L' ? L : G)[n]).join('') + '01010' + d.slice(7).map((n) => R[n]).join('') + '101';
  const pic = blank((bits.length + 24) * bar, h);
  [...bits].forEach((b, i) => { if (b === '1') dark(pic, (i + 12) * bar, 10, bar, h - 20); });
  return pic;
}
