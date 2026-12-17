import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const head = html.split('</head>')[0].split('<style>')[0];

test('built App Builder has discoverable sharing metadata and a locally hosted preview', () => {
  for (const property of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt']) {
    assert.match(head, new RegExp(`<meta property="${property}" content="[^"<>]+">`));
  }
  assert.match(head, /<meta name="description" content="[^"<>]+">/);
  assert.match(head, /<meta name="twitter:card" content="summary_large_image">/);
  const image = head.match(/<meta property="og:image" content="https:\/\/tools\.learningwaypoints\.com\/app-builder\/(share-preview\.jpg)">/);
  assert.ok(image);
  assert.match(head, /<meta property="og:url" content="https:\/\/tools\.learningwaypoints\.com\/app-builder\/">/);
  const bytes = readFileSync(new URL('../' + image[1], import.meta.url));
  assert.equal(bytes.readUInt16BE(0), 0xffd8); // JPEG start marker
  assert.doesNotMatch(head, /http-equiv="(?:content-security-policy|x-frame-options)"/i);
});
