// Verify locally vendored assets; no runtime or build-time network dependency.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const pin = JSON.parse(readFileSync(new URL('shared-components.json', root), 'utf8'));
// readyMade: the releases behind Add an object › Ready-made. Each keeps its own files, so apps made with it don't change.
for (const release of [pin, ...pin.readyMade]) for (const [local, asset] of Object.entries(release.assets)) {
  const hash = createHash('sha256').update(readFileSync(new URL(local, root))).digest('hex');
  if (hash !== asset.sha256) throw new Error('Shared component differs from pinned ' + release.version + ': ' + local);
}
console.log('Shared components verified: ' + pin.version + ' (' + pin.commit.slice(0, 7) + '); ready-made ' + pin.readyMade.map((r) => r.version).join(', '));
