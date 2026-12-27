// The made-up site: Pine Club, with its form written as an ordinary HTML form. No JavaScript in the page.
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tag = (kind, q, extra = '') => `<${kind} name="${q.entry}"${extra}`;

function field(q) {
  const label = `<span>${safe(q.label)}</span>`, options = q.options.map(safe);
  if (q.kind === 'short') return `<label>${label}${tag('input', q, ` type="${/email/i.test(q.label) ? 'email' : 'text'}"`)}></label>`;
  if (q.kind === 'long') return `<label>${label}${tag('textarea', q, ' rows="4"')}></textarea></label>`;
  if (q.kind === 'dropdown') return `<label>${label}${tag('select', q)}><option value="">Choose…</option>${options.map((o) => `<option>${o}</option>`).join('')}</select></label>`;
  const type = q.kind === 'ticks' ? 'checkbox' : 'radio';
  return `<fieldset><legend>${safe(q.label)}</legend>${options.map((o) => `<label class="pick">${tag('input', q, ` type="${type}" value="${o}"`)}> ${o}</label>`).join('')}</fieldset>`;
}
const page = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Pine Club</title>
<style>
body { font: 17px/1.6 system-ui, sans-serif; margin: 0; color: #1d2b24; background: #fbfcf8; }
header, main { max-width: 44rem; margin: 0 auto; padding: 1rem; }
nav a { margin-right: 1rem; } a { color: #1f6b45; }
form { display: grid; gap: 1rem; max-width: 32rem; } label { display: grid; gap: .35rem; font-weight: 600; }
input, textarea, select { font: inherit; padding: .5rem .7rem; border: 1px solid #9db3a6; border-radius: 6px; }
fieldset { border: 1px solid #9db3a6; border-radius: 6px; } .pick { display: block; font-weight: 400; }
button { justify-self: start; font: inherit; padding: .55rem 1.2rem; border: 0; border-radius: 6px; background: #1f6b45; color: #fff; }
.note { background: #fff4cf; padding: .6rem .8rem; border-radius: 6px; }
</style>
</head>
<body>
<header><strong>Pine Club</strong><nav><a href="index.html">Home</a><a href="join-us.html">Join us</a></nav></header>
<main>
${body}
</main>
</body>
</html>
`;
export const makeSite = (action, questions) => ({
  'index.html': page('Home', '<h1>Pine Club</h1>\n<p>A made-up club that walks among trees on Thursdays.</p>\n<p><a href="join-us.html">Join us</a></p>'),
  'join-us.html': page('Join us', `<h1>Join us</h1>
<p class="note">A test. Made-up answers only, please.</p>
<form method="post" action="${safe(action)}">
${questions.map(field).join('\n')}
<button type="submit">Send</button>
</form>`),
});
