// A tiny FAT12 writer: makes the CIRCUITPY drive (1 MB) from a list of files, so the student's code.py goes onto the
// pretend Pico without Python. Every name gets a long-file-name (VFAT) entry, so lib/adafruit_midi/control_change.py
// keeps its real name. Layout: 512-byte sectors, 1 sector a cluster, 2 FATs of 6 sectors, 512 root entries.
//   makeFat12({ 'code.py': '...', 'lib/adafruit_midi/__init__.py': '...' }) -> Uint8Array (1 MB)

const SECTOR = 512, TOTAL = 2048, RESERVED = 1, FATS = 2, FAT_SECTORS = 6, ROOT_ENTRIES = 512;
const ROOT_START = RESERVED + FATS * FAT_SECTORS;          // sector 13
const DATA_START = ROOT_START + (ROOT_ENTRIES * 32) / SECTOR; // sector 45
const CLUSTERS = TOTAL - DATA_START;                        // 2003, well under FAT12's 4085
const DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;           // 1 Jan 2026

export const FAT_SIZE = TOTAL * SECTOR;

export function makeFat12(files) {
  const img = new Uint8Array(FAT_SIZE);
  const fat = new Uint16Array(CLUSTERS + 2);
  fat[0] = 0xff8; fat[1] = 0xfff;
  let next = 2;
  const enc = new TextEncoder();

  function alloc(bytes) {
    const n = Math.ceil(bytes.length / SECTOR);
    if (!n) return 0;
    if (next + n > CLUSTERS + 2) throw new Error('The pretend Pico\'s drive is full.');
    const first = next;
    for (let i = 0; i < n; i++) {
      const c = next++;
      fat[c] = i === n - 1 ? 0xfff : c + 1;
      img.set(bytes.subarray(i * SECTOR, (i + 1) * SECTOR), (DATA_START + c - 2) * SECTOR);
    }
    return first;
  }

  // Build a tree: { files: Map(name -> bytes), dirs: Map(name -> tree) }
  const root = { files: new Map(), dirs: new Map() };
  for (const [path, body] of Object.entries(files)) {
    const parts = path.split('/').filter(Boolean);
    let d = root;
    for (const p of parts.slice(0, -1)) { if (!d.dirs.has(p)) d.dirs.set(p, { files: new Map(), dirs: new Map() }); d = d.dirs.get(p); }
    d.files.set(parts[parts.length - 1], typeof body === 'string' ? enc.encode(body) : body);
  }

  // Directory entries for one directory; subdirectories are written first so their clusters are known.
  function entries(tree, self, parent) {
    const out = [];
    const used = new Set();
    if (self !== null) { out.push(dirent('.          ', 0x10, self, 0)); out.push(dirent('..         ', 0x10, parent, 0)); }
    else out.push(dirent('CIRCUITPY  ', 0x08, 0, 0));
    const add = (name, attr, cluster, size) => {
      const short = shortName(name, used);
      out.push(...lfn(name, short), dirent(short, attr, cluster, size));
    };
    for (const [name, sub] of tree.dirs) {
      // A directory's own cluster has to be known before its entries ('.') are written: reserve it by size first.
      const count = 2 + [...sub.dirs.keys(), ...sub.files.keys()].reduce((n, k) => n + 1 + Math.ceil(k.length / 13), 0);
      const bytes = new Uint8Array(Math.ceil((count * 32) / SECTOR) * SECTOR || SECTOR);
      const cl = alloc(bytes);
      const inner = entries(sub, cl, self === null ? 0 : self);
      writeChain(inner, cl);
      add(name, 0x10, cl, 0);
    }
    for (const [name, bytes] of tree.files) add(name, 0x20, alloc(bytes), bytes.length);
    return out;
  }
  function writeChain(list, first) {
    const flat = concat(list);
    let c = first, off = 0;
    while (off < flat.length) {
      img.set(flat.subarray(off, off + SECTOR), (DATA_START + c - 2) * SECTOR);
      off += SECTOR; c = fat[c];
    }
  }

  const rootList = entries(root, null, 0);
  if (rootList.length > ROOT_ENTRIES) throw new Error('Too many files on the pretend Pico\'s drive.');
  img.set(concat(rootList), ROOT_START * SECTOR);

  // FAT12: two 12-bit entries in three bytes.
  const fatBytes = new Uint8Array(FAT_SECTORS * SECTOR);
  for (let i = 0; i < fat.length; i++) {
    const o = Math.floor(i * 1.5), v = fat[i];
    if (i & 1) { fatBytes[o] = (fatBytes[o] & 0x0f) | ((v & 0x0f) << 4); fatBytes[o + 1] = v >> 4; }
    else { fatBytes[o] = v & 0xff; fatBytes[o + 1] = (fatBytes[o + 1] & 0xf0) | (v >> 8); }
  }
  for (let f = 0; f < FATS; f++) img.set(fatBytes, (RESERVED + f * FAT_SECTORS) * SECTOR);

  bootSector(img);
  return img;
}

function bootSector(img) {
  const v = new DataView(img.buffer);
  img.set([0xeb, 0x3c, 0x90], 0);
  img.set(ascii('MSDOS5.0'), 3);
  v.setUint16(11, SECTOR, true); img[13] = 1; v.setUint16(14, RESERVED, true); img[16] = FATS;
  v.setUint16(17, ROOT_ENTRIES, true); v.setUint16(19, TOTAL, true); img[21] = 0xf8; v.setUint16(22, FAT_SECTORS, true);
  v.setUint16(24, 32, true); v.setUint16(26, 2, true); v.setUint32(28, 0, true); v.setUint32(32, 0, true);
  img[36] = 0x80; img[38] = 0x29; v.setUint32(39, 0x20261210, true);
  img.set(ascii('CIRCUITPY  '), 43); img.set(ascii('FAT12   '), 54);
  img[510] = 0x55; img[511] = 0xaa;
}

function dirent(short, attr, cluster, size) {
  const e = new Uint8Array(32), v = new DataView(e.buffer);
  e.set(ascii(short), 0); e[11] = attr;
  v.setUint16(16, DATE, true); v.setUint16(18, DATE, true); v.setUint16(24, DATE, true);
  v.setUint16(26, cluster, true); v.setUint32(28, size, true);
  return e;
}

// 8.3 name, always with a ~n tail unless the name already fits (upper-cased) and is free.
function shortName(name, used) {
  const dot = name.lastIndexOf('.');
  const base = (dot > 0 ? name.slice(0, dot) : name).toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
  const ext = (dot > 0 ? name.slice(dot + 1) : '').toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 3);
  const plain = base.slice(0, 8).padEnd(8) + ext.padEnd(3);
  if (base.length && base.length <= 8 && !used.has(plain)) { used.add(plain); return plain; }
  for (let n = 1; n < 1000; n++) {
    const tail = '~' + n;
    const s = (base.slice(0, 8 - tail.length) + tail).padEnd(8) + ext.padEnd(3);
    if (!used.has(s)) { used.add(s); return s; }
  }
  throw new Error('Too many similar file names: ' + name);
}

function lfn(name, short) {
  let sum = 0;
  for (const b of ascii(short)) sum = (((sum & 1) << 7) + (sum >> 1) + b) & 0xff;
  const chars = [...name].map((c) => c.charCodeAt(0));
  const n = Math.ceil(chars.length / 13);
  const padded = chars.concat(chars.length % 13 ? [0] : []);
  while (padded.length < n * 13) padded.push(0xffff);
  const out = [];
  for (let i = n; i >= 1; i--) {
    const e = new Uint8Array(32), v = new DataView(e.buffer);
    e[0] = i | (i === n ? 0x40 : 0); e[11] = 0x0f; e[13] = sum;
    const part = padded.slice((i - 1) * 13, i * 13);
    [1, 3, 5, 7, 9, 14, 16, 18, 20, 22, 24, 28, 30].forEach((off, k) => v.setUint16(off, part[k], true));
    out.push(e);
  }
  return out;
}

function ascii(s) { return Uint8Array.from(s, (c) => c.charCodeAt(0)); }
function concat(list) { const out = new Uint8Array(list.length * 32); list.forEach((e, i) => out.set(e, i * 32)); return out; }
