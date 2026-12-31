// Site Plan Jobs: shows the PDFs extension with pins & boxes stored in a table (page + mark columns).
export default {
  id: 'site-plan',
  title: 'Site Plan Jobs',
  tier: 'data',
  blurb: 'Open any PDF plan or document, drop pins or boxes linked to a jobs table, and jump straight between rows and marks.',
  tags: ['PDFs', 'Tables', 'Marks'],
  text: `# App Site Plan Jobs

- event text: 3
- size: wide
- extension pdf
- table jobs: page (number), mark, job, who, done (remembered)

  | page | mark | job | who | done |
  |---|---|---|---|---|
  | 1 | pin:0.2800,0.3200 | Door catches on floor | Ada | no |
  | 1 | pin:0.7100,0.2400 | Bath tap drips | Noor | yes |

---

# Screen Plan

- PlanPdf: pdf; x: 16; y: 16; width: 720; height: 640; marks: jobs
- Heading: text "Jobs on this PDF"; x: 756; y: 16; width: 420; height: 34
- HelpText: text "Press Open PDF to load a plan, then pick Pin or Box to add rows."; x: 756; y: 54; width: 420; height: 40
- JobTable: table view; x: 756; y: 102; width: 420; height: 320; shows: jobs
- StatusText: text "Tap a row or a mark to inspect it."; x: 756; y: 438; width: 420; height: 40

## JobTable.item clicked
- Show mark PlanPdf at JobTable.clickedIndex
- StatusText.text = "Showing row {JobTable.clickedIndex}"

## PlanPdf.mark added
- StatusText.text = "Added mark on page {PlanPdf.page}"

## PlanPdf.mark clicked
- StatusText.text = "Selected mark row {PlanPdf.selectedRow}"
`,
};
