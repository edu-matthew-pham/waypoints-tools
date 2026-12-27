// What a Google Form's public page says about its questions. Only for this test: a page on another site isn't allowed
// to read Google's page, so Site Builder itself would have to use a pre-filled link.
export const KINDS = { 0: 'short', 1: 'long', 2: 'choice', 3: 'dropdown', 4: 'ticks' };

export function readQuestions(html) {
  const found = /FB_PUBLIC_LOAD_DATA_ = ([\s\S]*?);<\/script>/.exec(html);
  if (!found) throw new Error('No questions on that page. The form may need a sign-in, or not be published.');
  const items = JSON.parse(found[1])[1][1] || [];
  return items.filter((i) => KINDS[i[3]] && i[4]?.[0]).map((i) => ({
    label: i[1] || '', kind: KINDS[i[3]], entry: 'entry.' + i[4][0][0], options: (i[4][0][1] || []).map((o) => o[0]).filter(Boolean),
    required: !!i[4][0][2], rule: i[4][0][4] ?? null }));
}
// The form's public link -> the address its answers go to
export function sendAddress(link) {
  const id = /^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)\//.exec(link)?.[1];
  if (!id) throw new Error('That isn’t a form’s public link: it should start https://docs.google.com/forms/d/e/');
  return `https://docs.google.com/forms/d/e/${id}/formResponse`;
}
