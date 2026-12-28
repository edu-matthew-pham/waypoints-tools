// Makes microbit/1/app-builder-microbit.hex, the program people drag onto a micro:bit V2: MicroPython with
// src/microbit-program.py as its main.py. Run it only after changing that file. It needs MicroPython's own hex:
//   node tools/microbit-program.mjs <micropython-microbit-v2.1.2.hex>
// from github.com/microbit-foundation/micropython-microbit-v2/releases (MIT; its licence is beside the hex).
import { readFileSync, writeFileSync } from 'node:fs';
import { MicropythonFsHex } from '@microbit/microbit-fs';

const here = new URL('../', import.meta.url);
const fs = new MicropythonFsHex(readFileSync(process.argv[2], 'utf8'));
fs.write('main.py', readFileSync(new URL('src/microbit-program.py', here), 'utf8'));
const hex = fs.getIntelHex();
writeFileSync(new URL('microbit/1/app-builder-microbit.hex', here), hex);
console.log(`microbit/1/app-builder-microbit.hex: ${(hex.length / 1024).toFixed(0)} KB`);
