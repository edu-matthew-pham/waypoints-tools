// Reads a QR code or barcode in one picture. Built on its own into scanner/1/reader.js (tools/build.mjs), about 180 KB, and
// fetched the first time a Scanner starts, as Safari and Firefox have no reader of their own. It runs in a worker, so the
// app doesn't stop while it looks. Pictures come in as { id, w, h, data } and go no further. Out: { id, code, kind }.
import QRCodeReader from '@zxing/library/esm/core/qrcode/QRCodeReader';
import EAN13Reader from '@zxing/library/esm/core/oned/EAN13Reader';
import EAN8Reader from '@zxing/library/esm/core/oned/EAN8Reader';
import UPCEReader from '@zxing/library/esm/core/oned/UPCEReader';
import Code128Reader from '@zxing/library/esm/core/oned/Code128Reader';
import Code39Reader from '@zxing/library/esm/core/oned/Code39Reader';
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap';
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer';
import GlobalHistogramBinarizer from '@zxing/library/esm/core/common/GlobalHistogramBinarizer';
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource';
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType';

const HARD = new Map([[DecodeHintType.TRY_HARDER, true]]);
const LINES = [EAN13Reader, EAN8Reader, UPCEReader, Code128Reader, Code39Reader];

// data: the picture's pixels, four numbers each
export function readCode({ w, h, data }) {
  const grey = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; j < grey.length; i += 4, j++) grey[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  const turned = () => { const out = new Uint8ClampedArray(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x * h + (h - 1 - y)] = grey[y * w + x]; return out; };
  const look = (Reader, pixels, a, b, Binarizer) => { try { return new Reader().decode(new BinaryBitmap(new Binarizer(new RGBLuminanceSource(pixels, a, b))), HARD).getText(); } catch { return ''; } };
  const qr = look(QRCodeReader, grey, w, h, HybridBinarizer) || look(QRCodeReader, grey, w, h, GlobalHistogramBinarizer);
  if (qr) return { code: qr, kind: 'qr' };
  for (const [pixels, a, b] of [[grey, w, h], [turned(), h, w]]) for (const Reader of LINES) { // the lines may go up and down
    const code = look(Reader, pixels, a, b, GlobalHistogramBinarizer);
    if (code) return { code, kind: 'bar' };
  }
  return { code: '', kind: '' };
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = (e) => postMessage({ id: e.data.id, ...readCode(e.data) });
