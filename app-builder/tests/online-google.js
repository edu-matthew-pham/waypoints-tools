// A stand-in for Google Sheets, for the online data tests: a made-up fixtures list, answered in the shape Google's
// gviz/tq address really uses (checked against Google's public sample sheet, 24 Dec 2026). Nothing here goes online.
export const SHEET = 'made-up-fixtures-sheet-0001';
export const LINK = `https://docs.google.com/spreadsheets/d/${SHEET}/edit?usp=sharing#gid=7`;

const text = (v) => (v === '' ? null : { v });
export const HEADINGS = ['Date', 'Team', 'Playing against', 'Place', 'Start'];
export const ROWS = [
  ['2027-02-13', 'Blue', 'Riverbend', 'Oval 1', [9, 30, 0, 0]],
  ['2027-02-13', 'Gold', 'Hilltop', 'Oval 2', [11, 0, 0, 0]],
  ['2027-02-27', 'Gold', 'Riverbend', 'Oval 1', ''], // "TBC" in a column of times: Google drops it
];
export const answer = (table) => `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify({ version: '0.6', reqId: '0', status: 'ok', sig: '1', table })});`;
// the made-up sheet's answer. Two empty columns come after the real ones, as Google sends them.
export function fixtures({ headings = HEADINGS, rows = ROWS } = {}) {
  const type = (h) => (h === 'Date' ? 'date' : h === 'Start' ? 'timeofday' : typeof rows[0]?.[headings.indexOf(h)] === 'number' ? 'number' : 'string');
  return answer({
    cols: [...headings.map((label, i) => ({ id: 'ABCDEFGH'[i], label, type: type(label) })), { id: 'Y', label: '', type: 'string' }, { id: 'Z', label: '', type: 'string' }],
    rows: rows.map((r) => ({ c: [...r.map((v, i) => {
      if (headings[i] === 'Date' && v) { const [y, m, d] = v.split('-').map(Number); return { v: `Date(${y},${m - 1},${d})`, f: `${d}/${m}/${y}` }; }
      return text(v);
    }), null, { v: null }] })),
  });
}
export const problemAnswer = (reason) => `google.visualization.Query.setResponse(${JSON.stringify({ version: '0.6', status: 'error', errors: [{ reason, message: reason }] })});`;
