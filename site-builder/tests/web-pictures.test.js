import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WEB_PICTURE_SITES, formatCredit, isApprovedImageHost, looksLikeWebPage,
  parseWebImageUrl, readWebMode, webImageAllowed, webImgCsp, webModeFromAddress,
} from '../src/core/web-pictures.js';
import { isWebPicture, pictureFile, webPictureId, webPictureUrl } from '../src/core/pictures.js';
import { add, newProject, packed, readProject } from '../src/core/tree.js';
import { linesToText, pageHtml, siteCss, usedWebPictures } from '../src/core/generate.js';
import { putPicture } from '../src/core/put-picture.js';
import { checkHtml } from '../src/core/check.js';
import { shareUrls } from '../src/core/share-link.js';

test('web-pictures URL parsing, page detection, approved hosts and CSP', () => {
  assert.equal(WEB_PICTURE_SITES.length, 2);
  assert.equal(readWebMode('APPROVED'), 'approved');
  assert.equal(readWebMode('nope'), null);
  assert.equal(webModeFromAddress('?level=2&web-pictures=off'), 'off');

  assert.equal(parseWebImageUrl('http://example.com/a.jpg').ok, false);
  assert.equal(parseWebImageUrl('javascript:alert(1)').ok, false);
  assert.equal(parseWebImageUrl('file:///c:/a.jpg').ok, false);
  const ok = parseWebImageUrl('https://upload.wikimedia.org/wikipedia/commons/a.jpg');
  assert.equal(ok.ok, true);
  assert.equal(ok.looksLikePage, false);

  assert.equal(looksLikeWebPage('https://openverse.org/image/12345'), true);
  assert.equal(looksLikeWebPage('https://www.pics4learning.com/details.php?img=eagle.jpg'), true);
  assert.equal(looksLikeWebPage('https://example.com/photos/bird.png'), false);

  assert.equal(isApprovedImageHost('upload.wikimedia.org'), true);
  assert.equal(isApprovedImageHost('live.staticflickr.com'), true);
  assert.equal(isApprovedImageHost('farm6.staticflickr.com'), true);
  assert.equal(isApprovedImageHost('www.pics4learning.com'), true);
  assert.equal(isApprovedImageHost('evil.example.com'), false);

  assert.equal(webImageAllowed('https://example.com/a.png', 'any').ok, true);
  assert.equal(webImageAllowed('https://example.com/a.png', 'approved').ok, false);
  assert.equal(webImageAllowed('https://upload.wikimedia.org/a.png', 'approved').ok, true);
  assert.equal(webImageAllowed('https://upload.wikimedia.org/a.png', 'off').ok, false);

  assert.equal(webImgCsp('off'), 'data: blob:');
  assert.match(webImgCsp('approved'), /upload\.wikimedia\.org/);
  assert.equal(webImgCsp('any'), 'data: blob: https:');
});

test('credit formatting, HTML/CSS generation, and project round-trip for web pictures', () => {
  assert.equal(formatCredit('Jane Doe', 'Openverse'), 'Photo by Jane Doe, Openverse');
  assert.equal(formatCredit('Jane Doe', ''), 'Photo by Jane Doe');
  assert.equal(formatCredit('', 'Pics4Learning'), 'From Pics4Learning');
  assert.equal(formatCredit('', ''), '');

  const p = newProject();
  const img = add(p.pages[0], null, 'image');
  // Without credit: plain <img>, no .picture-credit CSS
  assert.doesNotMatch(linesToText(pageHtml(p.pages[0], p).lines), /<figure/);
  assert.doesNotMatch(linesToText(siteCss(p)), /\.picture-credit/);

  // With web URL + credit
  const url = 'https://upload.wikimedia.org/wikipedia/commons/bird.jpg';
  img.props.picture = webPictureId(url);
  img.props.alt = 'A kookaburra';
  img.props.creditBy = 'Jane Doe';
  img.props.creditFrom = 'Openverse';
  assert.equal(isWebPicture(img.props.picture), true);
  assert.equal(webPictureUrl(img.props.picture), url);
  assert.equal(pictureFile(img.props.picture), url);

  const html = linesToText(pageHtml(p.pages[0], p).lines);
  assert.match(html, /<figure class="picture-credit">/);
  assert.match(html, /<img src="https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/bird\.jpg" alt="A kookaburra">/);
  assert.match(html, /<figcaption>Photo by Jane Doe, Openverse<\/figcaption>/);
  assert.match(linesToText(siteCss(p)), /\.picture-credit figcaption/);
  assert.deepEqual(usedWebPictures(p), [url]);

  // Round-trip through readProject
  const restored = readProject(packed(p));
  const rImg = restored.pages[0].children[0];
  assert.equal(rImg.props.picture, webPictureId(url));
  assert.equal(rImg.props.creditBy, 'Jane Doe');
  assert.equal(rImg.props.creditFrom, 'Openverse');

  // Unsafe url: scheme is rejected by readProject (falls back to default built-in)
  const bad = packed(p);
  bad.pages[0].children[0].props.picture = 'url:javascript:alert(1)';
  const safe = readProject(bad);
  assert.equal(isWebPicture(safe.pages[0].children[0].props.picture), false);
});

test('putPicture with credit inserts a figure, checkHtml respects webMode, and shareUrls includes web-pictures', () => {
  const out = putPicture('<h1>Birds</h1>\n', 15, 'https://example.com/b.jpg', {
    alt: 'A kookaburra',
    credit: 'Photo by Jane Doe, Openverse',
  });
  assert.match(out.html, /<figure class="picture-credit">/);
  assert.match(out.html, /<img src="https:\/\/example\.com\/b\.jpg" alt="A kookaburra">/);
  assert.match(out.html, /<figcaption>Photo by Jane Doe, Openverse<\/figcaption>/);

  const tag = '<img src="https://example.com/a.jpg" alt="A bird">';
  assert.equal(checkHtml(tag, undefined, [], [], 'any').length, 0);
  assert.match(checkHtml(tag, undefined, [], [], 'approved')[0].text, /aren’t allowed/);
  assert.match(checkHtml(tag, undefined, [], [], 'off')[0].text, /turned off/);

  const urls = shareUrls('https://tools.learningwaypoints.com/site-builder/', 'z.abc', { level: '2', lock: true, webPictures: 'approved' });
  assert.match(urls.open, /web-pictures=approved/);
});
