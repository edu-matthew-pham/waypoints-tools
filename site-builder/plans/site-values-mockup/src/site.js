// The made-up site in the mock-up, written as the Text tab shows it. No apps.
import { readSiteText } from '../../../src/core/site-text-read.js';
const FINDS = [['frog', 'Banjo frog', 'Creek. Listen for a single plonk.', 'Limnodynastes dumerilii'], ['dragonfly', 'Dragonfly', 'Creek. Look over the still water.', 'Order Odonata, suborder Anisoptera'],
  ['fern', 'Tree fern', 'Fern gully. Its trunk is taller than you.', 'Dicksonia antarctica'], ['fungi', 'Orange fungi', 'Fern gully. Check the fallen logs.', 'Omphalotus nidiformis is a pale one that glows'],
  ['eagle', 'Wedge-tailed eagle', 'Lookout. Watch for a diamond-shaped tail.', 'Aquila audax'], ['daisy', 'Golden everlasting', 'Lookout. The petals feel like paper.', 'Xerochrysum bracteatum']];
FINDS[3][3] = 'Kingdom Fungi, not a plant at all';
const TEXT = `# Site Magpie Hill Trail
- event text: 3
- style: Clean
- colours: Forest
- value expert = false
- value found = 0 (remembered)
${FINDS.map(([id]) => `- value ${id} = false (remembered)`).join('\n')}
- css:
  .expert { padding: 0.5rem 0.75rem; border-left: 4px solid #1b6b3a; background: #e8f6ec; }

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Magpie Hill Trail is a made-up place, for practice.

# Page Home
- title: Magpie Hill Trail
- Heading 1: A short walk with a lot living on it
- Paragraph: Six things to find, from the creek to the lookout.
- Button to explore.html: Start looking
- Heading 2: Your finds
- Paragraph: You have found **{Site.found} of 6**.
- Paragraph: You found them all. Well done!
  @show when: Site.found == 6
- Action button, id start-again: Start again
  @show when: Site.found > 0
- Heading 2: Expert mode
- Paragraph: Adds each find’s scientific name, and notes for people who know the trail.
- Action button, id expert-on: Turn on expert mode
  @show when: Site.expert == false
- Action button, id expert-off: Turn off expert mode
  @show when: Site.expert == true

## start-again clicked
- Reset Site

## expert-on clicked
- Site.expert = true

## expert-off clicked
- Site.expert = false

# Page Explore
- title: Explore: Magpie Hill Trail
- Heading 1: What can you find?
- Paragraph: {Site.found} of 6 found
- Card row
${FINDS.map(([id, name, where, expert]) => `  - Card
    - Heading 3: ${name}
    - Paragraph: ${where}
    - Paragraph: ${expert}
      @classes: expert
      @show when: Site.expert == true
    - Action button, id found-${id}: I found it
      @show when: Site.${id} == false
    - Paragraph: ✓ Found
      @show when: Site.${id} == true`).join('\n')}
${FINDS.map(([id]) => `
## found-${id} clicked
- Site.${id} = true
- Site.found += 1`).join('\n')}

# Page Plan your visit
- title: Plan your visit: Magpie Hill Trail
- Heading 1: Plan your visit
- Paragraph: Allow an hour and a half. Bring water, as there’s no tap on the trail.
- Paragraph: Wind from the west brings the eagles closest, usually mid-morning.
  @classes: expert
  @show when: Site.expert == true
- Image hills: Green hills under a morning sun
`;
export function trailSite() {
  const read = readSiteText(TEXT);
  if (read.errors.length) throw new Error('The example site: ' + JSON.stringify(read.errors));
  read.project.valuesKey = 'magpie-hill-trail';
  return read.project;
}
