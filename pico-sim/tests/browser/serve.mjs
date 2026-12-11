// A tiny static server for the browser tests (serves pico-sim/).
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', sf3: 'application/octet-stream', py: 'text/plain' };
export function serve() {
  return new Promise((res) => {
    const srv = http.createServer((q, s) => {
      const f = root + decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html').slice(1);
      if (!existsSync(f)) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); s.end(readFileSync(f));
    }).listen(0, () => res({ url: `http://localhost:${srv.address().port}/`, close: () => srv.close() }));
  });
}
