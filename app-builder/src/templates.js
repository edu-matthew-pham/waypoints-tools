// Tiered template gallery registry and loader (no DOM).
// Keeps src/samples.js intact for published ?sample= lesson links.
import { readEventText } from './core/event-text-read.js';
import { validateHead } from './core/pattern-model.js';
import { SAMPLES } from './samples.js';
import flashcards from './templates/flashcards.js';
import budget from './templates/budget.js';
import checklist from './templates/checklist.js';
import timerScoreboard from './templates/timer-scoreboard.js';
import toolkit from './templates/toolkit.js';
import logbook from './templates/logbook.js';
import catalogue from './templates/catalogue.js';
import kanban from './templates/kanban.js';
import dataLogger from './templates/data-logger.js';
import linkedTables from './templates/linked-tables.js';
import pretendUsers from './templates/pretend-users.js';
import sketchbook from './templates/sketchbook.js';
import fieldGuide from './templates/field-guide.js';
import storyGuide from './templates/story-guide.js';
import memoryMatch from './templates/memory-match.js';
import wordGuess from './templates/word-guess.js';
import gridStudio from './templates/grid-studio.js';
import reflexArcade from './templates/reflex-arcade.js';
import jamPad from './templates/jam-pad.js';
import soundboard from './templates/soundboard.js';
import aiShapes from './templates/ai-shapes.js';
import pendulumLabTpl from './templates/pendulum-lab.js';
import customEmbed from './templates/custom-embed.js';
import writeAReply from './templates/write-a-reply.js';
import writeFeedback from './templates/write-feedback.js';
import receipts from './templates/receipts.js';
import fieldworkLog from './templates/fieldwork-log.js';
import coolRoom from './templates/cool-room.js';
import bandSongs from './templates/band-songs.js';
import websiteMessages from './templates/website-messages.js';
import caseTimeline from './templates/case-timeline.js';
import changesLog from './templates/changes-log.js';
import requestAndDecide from './templates/request-and-decide.js';
import documentChecklist from './templates/document-checklist.js';
import rentalCondition from './templates/rental-condition.js';
import developmentRecord from './templates/development-record.js';
import hireDesk from './templates/hire-desk.js';
import sitePlan from './templates/site-plan.js';
import { codePractice, pagePractice } from './templates/code-practice.js';
import cafeStocktake from './templates/cafe-stocktake.js';
import loanTracker from './templates/loan-tracker.js';
import readingAnalysis from './templates/reading-analysis.js';
import numberLine from './templates/number-line.js';
import leverLabelling from './templates/lever-labelling.js';
import probabilityTrials from './templates/probability-trials.js';
import materialsEstimator from './templates/materials-estimator.js';
import imageComparison from './templates/image-comparison.js';
import chronologicalExplorer from './templates/chronological-explorer.js';
import {imageHotspots,textIdentification} from './templates/identification.js';
import linearExplorer from './templates/linear-explorer.js';
import makeATune from './templates/make-a-tune.js';
import instrumentLab from './templates/instrument-lab.js';

// The groups in the Templates window. Each template's own tier says which one it's in. `also` names a second one, only where
// people would really look in both; never a third.
export const TEMPLATE_TIERS = [
  { id: 'common', label: 'Everyday', blurb: 'Everyday tools and classroom staples. Many can be made your own by editing a table.' },
  { id: 'data', label: 'Data & Media', blurb: 'Collections, boards and logs, with search, photos, drawing and voice notes.' },
  { id: 'work', label: 'Records & Work', blurb: 'Keep track of jobs, stock, bookings and what happened, with pages to print or send.' },
  { id: 'games', label: 'Games', blurb: 'Small games and a pixel studio, with timers, copies and grids.' },
  { id: 'music', label: 'Music & Sound', blurb: 'Play, record and arrange sounds. Make a Tune is a good first one to change.' },
  { id: 'science', label: 'Maths & Science', blurb: 'Record an experiment, explore a graph, or try an AI model.' },
  { id: 'embeds', label: 'Embeds', blurb: 'Activities and widgets that run inside an embedded page. Use them as they are, or change their code. They’re shared as a file, not a link.' },
  { id: 'lessons', label: 'Tutorial apps', blurb: 'The starter apps used in the Learning Waypoints guided tutorials.' },
];

// its own templates first, then the ones that are also in it
export const templatesIn = (tier) => [...TEMPLATES.filter((t) => t.tier === tier), ...TEMPLATES.filter((t) => t.also === tier)];

const LESSON_TEMPLATES = [
  { id: 'lesson-tracker', title: 'Practice tracker', tier: 'lessons', blurb: 'Typed minutes input added to a running total.', tags: ['Level 2'], make: SAMPLES['Practice tracker'] },
  { id: 'lesson-chores', title: 'Chores checklist', tier: 'lessons', blurb: 'Tap tick boxes that switch between done and to-do.', tags: ['Level 2'], make: SAMPLES['Chores checklist'] },
  { id: 'lesson-water', title: 'Water tracker', tier: 'lessons', blurb: 'Daily glass counter with a goal cap and reset.', tags: ['Level 2'], make: SAMPLES['Water tracker'] },
  { id: 'lesson-journal', title: 'Values journal', tier: 'lessons', blurb: 'Three-screen journal saving entries into a List.', tags: ['Level 3', 'Lists'], make: SAMPLES['Values journal'] },
  { id: 'lesson-creatures', title: 'Creature stats', tier: 'lessons', blurb: 'Three copies of one object with animated stat bars.', tags: ['Level 3', 'Picking'], make: SAMPLES['Creature stats'] },
  { id: 'lesson-goal', title: 'Minutes and goal (two screens)', tier: 'lessons', blurb: 'Two-screen tracker with a sub-event goal check.', tags: ['Level 2', '2 screens'], make: SAMPLES['Minutes and goal (two screens)'] },
  { id: 'lesson-copies', title: 'Daily chores (copies)', tier: 'lessons', blurb: 'One Chore button copied three times with object variables.', tags: ['Level 3', 'Picking'], make: SAMPLES['Daily chores (copies)'] },
];

export const TEMPLATES = [
  checklist,
  timerScoreboard,
  flashcards,
  toolkit,
  budget,
  writeAReply,
  writeFeedback,
  logbook,
  catalogue,
  kanban,
  linkedTables,
  pretendUsers,
  fieldworkLog,
  caseTimeline,
  changesLog,
  requestAndDecide,
  documentChecklist,
  rentalCondition,
  developmentRecord,
  hireDesk,
  sitePlan,
  websiteMessages,
  bandSongs,
  coolRoom,
  cafeStocktake,
  codePractice,
  pagePractice,
  sketchbook,
  fieldGuide,
  storyGuide,
  loanTracker,
  receipts,
  memoryMatch,
  wordGuess,
  gridStudio,
  reflexArcade,
  makeATune,
  instrumentLab,
  soundboard,
  jamPad,
  dataLogger,
  linearExplorer,
  aiShapes,
  pendulumLabTpl,
  customEmbed,
  readingAnalysis,
  numberLine,
  leverLabelling,
  probabilityTrials,
  materialsEstimator,
  imageComparison,
  chronologicalExplorer,
  imageHotspots,
  textIdentification,
  ...LESSON_TEMPLATES,
];

const BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]));

// A link to a template that was replaced opens the one that took its place
const REPLACED = { 'mark-class-set': 'receipts' };

export function templateById(id) {
  return BY_ID.get(REPLACED[id] || id) || null;
}

// inSite: the version inside one of Site Builder's own templates, where that has messages for its page (flashcards.js)
export function buildTemplate(id, { inSite = false } = {}) {
  const tpl = templateById(id);
  if (!tpl) return null;
  if (tpl.make) return tpl.make();
  const parsed = readEventText((inSite && tpl.siteText) || tpl.text);
  if (parsed.errors.length) {
    const first = parsed.errors[0];
    throw new Error(`Template "${id}" failed to parse at line ${first.line}: ${first.message}`);
  }
  // The text only names its pictures; a template with its own keeps the files beside the text
  parsed.project.assets = Object.entries(tpl.pictures || {}).map(([name, data]) => ({ name, data }));
  // One made for Supabase carries the choices its tables' setup window starts with (ui/supabase-setup.js). Until then they're example rows
  for (const [name, choices] of Object.entries(tpl.rows || {})) parsed.project.variables.find((v) => v.name === name).source = { kind: 'supabase', ...structuredClone(choices) };
  return parsed.project;
}

export async function loadTemplate(id, { fetchModel } = {}) {
  const tpl = templateById(id);
  if (!tpl) return null;
  const project = buildTemplate(id);
  if (tpl.pageUrl) {
    try {
      const response = await fetch(tpl.pageUrl, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      tpl.prepare(project, await response.text());
      return { project };
    } catch (e) {
      return { project: null, warning: `Could not open ${tpl.title}: ${e?.message || 'offline'}. Try again when online.` };
    }
  }
  if (!tpl.modelUrl) return { project };
  try {
    const get = fetchModel || (async (url) => {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    const parsed = await get(tpl.modelUrl);
    validateHead(parsed);
    project.model = { ...parsed, name: tpl.modelName || tpl.id };
    return { project };
  } catch (e) {
    return {
      project,
      warning: `Opened ${tpl.title}, but the pre-trained model (${tpl.modelUrl}) could not be loaded (${e?.message || 'offline'}). Load a .json model in the left sidebar.`,
    };
  }
}
