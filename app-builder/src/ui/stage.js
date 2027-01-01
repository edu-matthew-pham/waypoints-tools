// Renders a screen's items as plain DOM inside a phone-shaped stage.
// Dumb on purpose: it is given a list of items and draws them. It knows nothing
// about events. In design mode it also handles select / drag / resize.
//
// item = { id, kind: 'button'|'text'|'input', props: { x, y, w, h, text, visible } }
import { onSide } from '../core/behaviours.js';
import { h } from './dom.js';
import { DEVICES } from '../core/project.js';
import { PANEL_BAR, insideLayout, tabNames } from '../core/components.js';
import { RENDER } from './component-ui.js';
import { growCard, wordsHeights } from './grow-cards.js';
import { growStacks } from './grow-stacks.js';
import { wireDrag } from './stage-drag.js';
import { wireTable } from './stage-table.js';
import { wirePick } from './stage-pick.js';
import { isPanel, wirePanels } from './stage-panel.js';
import { spoken } from './words.js';

const drawnAs = (it) => (it.kind === 'dropdown' && it.props.search ? 'pick' : it.kind);
import { wireReorder } from './stage-reorder.js';
import { wireBehaviours } from './stage-behaviours.js';
import { readMessage } from '../core/embed-bridge.js';
import { arrange, EDGE, PHONE_WIDTH } from '../core/phone-layout.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));


// Under an object showing a Google Sheet's rows: how fresh they are, and a button to ask again (player.js, online-loader.js).
// The button stays the same element, so it keeps the keyboard focus through a refresh.
// A Dropdown's label, above it. (A Text input and a Tick list draw their own.)
function drawLabel(n, text = '') {
  if (!text) { if (n.label) { n.label.remove(); n.label = null; n.wrap.classList.remove('has-label'); } return; }
  if (!n.label) { n.label = h('div', { class: 'inp-label', 'aria-hidden': 'true' }); n.wrap.prepend(n.label); n.wrap.classList.add('has-label'); } // the box says it itself, as its name
  if (n.label.textContent !== text) n.label.textContent = text;
}
function drawOnline(n, online) {
  if (!online) { if (n.bar) { n.bar.remove(); n.bar = null; n.wrap.classList.remove('has-online'); } return; }
  if (!n.bar) {
    n.bar = h('div', { class: 'online-bar' }, h('span', { role: 'status' }), h('button', { type: 'button', 'data-ab': 'online-refresh' }));
    n.wrap.append(n.bar); n.wrap.classList.add('has-online');
  }
  const [words, button] = n.bar.children, text = online.note ? `${online.text.replace(/\.$/, '')}. ${online.note}` : online.text;
  if (words.textContent !== text) words.textContent = text;
  n.bar.classList.toggle('warn', online.warn);
  button.hidden = !online.button; button.dataset.table = online.table;
  if (!online.busy && button.textContent !== online.button) button.textContent = online.button;
  button.setAttribute('aria-disabled', String(online.busy));
}

// What a form's button found wrong with this box (Checks form): words under it, joined to it for a screen reader
let problems = 0;
function drawProblem(n, { needed, problem = '', kind }) {
  const blanks = kind === 'input' && n.inner.querySelector(':scope > .blanks:not([hidden])');
  const control = blanks || kind === 'ticklist' ? blanks || n.inner : ['input', 'dropdown', 'toggle'].includes(kind) && (n.inner.matches('select') ? n.inner : n.inner.querySelector('input, textarea'));
  if (!control) return;
  if (n.said && n.said !== control) for (const a of ['aria-required', 'aria-describedby', 'aria-invalid']) n.said.removeAttribute(a); // it has changed between its words and its blanks
  n.said = control;
  const box = !blanks && (kind === 'input' || kind === 'dropdown'); // a group of ticks can't be said to be required, only described
  if (needed && box) control.setAttribute('aria-required', 'true'); else control.removeAttribute('aria-required');
  n.wrap.classList.toggle('wrong', !!problem);
  if (!problem) { if (n.problem) { n.problem.remove(); n.problem = null; control.removeAttribute('aria-describedby'); control.removeAttribute('aria-invalid'); } return; }
  if (!n.problem) {
    n.problem = h('div', { class: 'problem', id: `problem${++problems}` }, h('span', { class: 'problem-mark', 'aria-hidden': 'true' }, '!'), h('span', {}));
    n.wrap.append(n.problem);
  }
  if (n.problem.lastChild.textContent !== problem) n.problem.lastChild.textContent = problem;
  control.setAttribute('aria-describedby', n.problem.id); if (kind !== 'ticklist' && !blanks) control.setAttribute('aria-invalid', 'true');
}

export class Stage {
  constructor(host, { design = false, on = {} } = {}) {
    this.design = design;
    this.on = on;
    this.nodes = new Map();
    this.items = new Map();
    this.selected = null;
    this.drag = null;
    this.pick = null;
    this.host = host;
    this.size = DEVICES.web;
    this.scale = 1;
    this.el = h('div', { class: 'stage' + (design ? ' design' : ''), tabindex: '-1' });
    this.inner = h('div', { class: 'stage-inner', style: 'position:relative' }, this.el);
    host.append(this.inner);
    this.setSize(DEVICES.web);
    this.#wire();
  }

  #wire() {
    if (this.design) {
      this.panels = wirePanels(this);
      this.el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return; // right-click opens the context menu; it must not start a drag
        const w = e.target.closest('.w');
        if (!w) { this.on.select?.(null); return; }
        const id = w.dataset.id;
        if (this.items.get(id)?.home) { this.on.select?.(null); this.on.guest?.(this.items.get(id)); return; } // it's from another screen
        // Clicking a tab button in Design mode switches the previewed tab without starting a drag
        const tabBtn = e.target.closest('.tab-btn');
        if (tabBtn && w.classList.contains('w-tabs')) {
          this.on.select?.(id);
          this.on.tabPick?.(id, tabBtn.dataset.tab);
          e.preventDefault();
          return;
        }
        this.on.select?.(id);
        const it = this.items.get(id);
        if (!it) return;
        const parentItem = it.props.parent ? this.items.get(it.props.parent) : null;
        const parentLayout = parentItem ? insideLayout(parentItem.kind, parentItem.props) : 'free';
        const inStack = !!parentItem && parentLayout !== 'free';
        this.drag = {
          id, mode: e.target.closest('.handle') ? 'resize' : 'move',
          sx: e.clientX, sy: e.clientY,
          parent: it.props.parent || null, parentLayout, inStack,
          ...it.props, moved: false, insertBeforeId: undefined,
        };
        if (isPanel(it) && this.drag.mode === 'move') this.drag = null; // it's always in the middle
        this.el.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      this.el.addEventListener('pointermove', (e) => {
        const d = this.drag;
        if (!d) return;
        const dx = (e.clientX - d.sx) / this.scale, dy = (e.clientY - d.sy) / this.scale; // the stage may be shown smaller
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        d.moved = true;
        if (d.mode === 'resize') {
          const parentItem = d.parent ? this.items.get(d.parent) : null;
          const body = this.#bodyFor(this.items.get(d.id));
          const limW = body?.clientWidth || (parentItem ? parentItem.props.w : this.size.w);
          const limH = parentItem?.props.scroll || parentItem?.kind === 'repeater' ? 2000 : (body?.clientHeight || (parentItem ? parentItem.props.h : this.size.h));
          const panel = isPanel(this.items.get(d.id)), by = panel ? 2 : 1; // from the middle, both edges move
          const maxW = Math.max(24, limW - (panel ? 16 : d.inStack ? 0 : d.x));
          const maxH = Math.max(20, limH - (panel ? 16 : d.inStack ? 0 : d.y));
          this.on.move?.(d.id, { w: clamp(Math.round(d.w + dx * by), 24, maxW), h: clamp(Math.round(d.h + dy * by), 20, maxH) });
          return;
        }
        // Move mode: stay within the object's current parent (reorder siblings in a flow container; move x/y in free layout)
        if (d.inStack) {
          d.insertBeforeId = this.#stackInsertBefore(d.parent, d.parentLayout, e.clientX, e.clientY, d.id);
          this.#markInsertSibling(d.insertBeforeId);
          return;
        }
        const parentItem = d.parent ? this.items.get(d.parent) : null;
        const body = this.#bodyFor(this.items.get(d.id));
        const limW = body?.clientWidth || (parentItem ? parentItem.props.w : this.size.w);
        const limH = parentItem?.props.scroll || parentItem?.kind === 'repeater' ? 3000 : (body?.clientHeight || (parentItem ? parentItem.props.h : this.size.h));
        this.on.move?.(d.id, {
          x: clamp(Math.round(d.x + dx), 0, Math.max(0, limW - d.w)),
          y: clamp(Math.round(d.y + dy), 0, Math.max(0, limH - d.h)),
        });
      });
      const end = () => {
        const d = this.drag;
        this.drag = null;
        this.#markInsertSibling(null);
        if (!d?.moved) return;
        if (d.mode === 'move' && d.inStack && d.insertBeforeId !== undefined) {
          this.on.reorder?.(d.id, d.insertBeforeId);
          return;
        }
        this.on.commit?.();
      };
      this.el.addEventListener('pointerup', end);
      this.el.addEventListener('pointercancel', end);
    } else {
      this.drags = wireDrag(this, spoken); // first, so a tap that drops something isn't also a click
      this.extras = wireBehaviours(this, spoken);
      this.grips = wireReorder(this);
      wireTable(this);
      wirePick(this); // before the panels, so Escape closes its list first
      this.panels = wirePanels(this);
      this.el.tabIndex = 0; // the app can be focused, so key events reach it
      this.el.addEventListener('click', (e) => {
        const w = e.target.closest('.w');
        const again = !this.pick && e.target.closest('.online-bar button');
        if (again) { this.on.refresh?.(again.dataset.table); return; }
        if (this.pick) { e.preventDefault(); e.stopPropagation(); if (w) this.pick(w.dataset.id); return; }
        if (w) this.on.click?.(w.dataset.id);
        const row = e.target.closest('.lst-row');
        // on a card someone designed, a tap on its words or picture chooses the card; one on a button or a box is only for that
        const owner = row?.closest('.w');
        if (w && row && (owner === w ? !e.target.closest('.tbl-cell') : !e.target.closest('button, input, select, textarea, label, a, audio, video'))) this.on.itemClick?.(owner.dataset.id, Number(row.dataset.index));
        const cell = e.target.closest('.grd-cell');
        if (w && cell) this.on.gridClick?.(w.dataset.id, Number(cell.dataset.row), Number(cell.dataset.col));
      });
      // sounds and videos report what their players do (media events don't bubble, so listen while capturing)
      for (const type of ['play', 'pause', 'ended']) this.el.addEventListener(type, (e) => {
        const w = e.target.closest?.('.w');
        if (!w || (type === 'pause' && e.target.ended) || e.target.closest('.rec')) return; // the Recorder's own preview isn't an event
        // a trimmed recording (…#t=start,end) pauses at its end instead of ending: report that as ended
        const range = /#t=[\d.]+,([\d.]+)$/.exec(e.target.currentSrc || '');
        if (type === 'pause' && range && e.target.currentTime >= Number(range[1]) - 0.15) { this.on.media?.(w.dataset.id, 'ended'); return; }
        this.on.media?.(w.dataset.id, type);
      }, true);
      this.el.addEventListener('input', (e) => {
        const w = e.target.closest('.w');
        if (!w || e.target.closest('.tbl, .cards-bar')) return; // stage-table.js's
        const read = RENDER[this.nodes.get(w.dataset.id)?.kind]?.read;
        this.on.input?.(w.dataset.id, read ? read(e.target) : e.target.value);
      });
      // An Embed's page sending a value: only from that iframe's own window (a page's origin is "null", so the window is
      // the check, not the origin), only a name the Embed lists, only one plain value (core/embed-bridge.js).
      this.onMessage = (e) => {
        if (!e.source) return;
        for (const [id, n] of this.nodes) {
          if (n.kind !== 'embed' || n.inner.querySelector('iframe')?.contentWindow !== e.source) continue;
          const m = readMessage(e.data, this.items.get(id)?.props.sends);
          if (m) this.on.embed?.(id, m.name, m.value);
          return;
        }
      };
      window.addEventListener('message', this.onMessage);
      // pressed / released: release goes to the object that was pressed, even if the pointer slid off it
      let pressed = null;
      this.el.addEventListener('pointerdown', (e) => {
        if (this.pick || e.button !== 0) return;
        const w = e.target.closest('.w');
        if (w) { pressed = w.dataset.id; this.on.press?.(pressed); }
      });
      const up = () => { if (pressed) { const id = pressed; pressed = null; this.on.release?.(id); } };
      this.el.addEventListener('pointerup', up);
      this.el.addEventListener('pointercancel', up);
      // keyboard: ignored while typing in a text box (that box has its own events); Enter in a text box = submit
      const typing = (t) => t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && ['text', 'number', 'date', 'time'].includes(t.type));
      this.el.addEventListener('keydown', (e) => {
        if (this.pick || e.ctrlKey || e.metaKey || e.altKey) return;
        const w = e.target.closest?.('.w');
        if (typing(e.target)) { if (e.key === 'Enter' && w && e.target.tagName !== 'TEXTAREA') this.on.submit?.(w.dataset.id); return; }
        this.on.key?.(e.key, true);
        if ((e.target === this.el || e.target.classList.contains('choice')) && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); // don't scroll the page
      });
      this.el.addEventListener('keyup', (e) => { if (!typing(e.target)) this.on.key?.(e.key, false); });
      this.el.addEventListener('focusin', (e) => { this.focused = e.target; this.el.classList.add('kb-focus'); });
      this.el.addEventListener('focusout', (e) => {
        this.focused = null;
        if (this.el.contains(e.relatedTarget)) return;
        // A clicked button that goes away (Go to screen redraws the stage) takes the focus with it, so keys would stop
        // reaching the app until it was clicked again (21 Dec 2026: a reaction timer's Start, then Space). If the focus
        // fell to the page because the focused object was removed, give it back to the app.
        if (!e.relatedTarget) {
          const gone = e.target;
          setTimeout(() => {
            if (!gone.isConnected && this.el.isConnected && (document.activeElement === document.body || !document.activeElement)) this.el.focus({ preventScroll: true });
          }, 0);
        }
        this.el.classList.remove('kb-focus');
        this.on.keysReset?.(); // a key released while the app wasn't focused would otherwise stay "held"
      });
    }
  }

  // the element something is inside: a Container's or a tab's, or its own row's card
  #bodyFor(it) {
    if (isPanel(it)) return null; // straight on the screen, over the rest
    const n = it?.props.parent ? this.nodes.get(it.props.parent) : null;
    return (it?.card !== undefined ? n?.inner._cards?.get(it.card) : n?.body) || null;
  }

  // Long words on a card get the room they need (grow-cards.js)
  #growCards(items) {
    const cards = new Map(), measure = [];
    for (const it of items) {
      if (it.card === undefined || this.items.get(it.props.parent)?.kind !== 'repeater') continue;
      const n = this.nodes.get(it.id), body = this.#bodyFor(it), p = it.props;
      if (!body) continue;
      if (!cards.has(body)) cards.set(body, []);
      cards.get(body).push({ p, n });
      if (it.kind !== 'text' || p.visible === false) { n.words = n.grown && p.visible !== false ? { tall: n.grown } : null; continue; } // a Container on it that got taller
      const key = `${p.w} ${p.style} ${p.text}`;
      if (n.words?.key !== key || !n.words.tall) measure.push((n.words = { key, el: n.inner, tall: 0 }));
    }
    if (measure.length) wordsHeights(measure.map((m) => m.el)).forEach((tall, i) => { measure[i].tall = tall; });
    for (const [body, parts] of cards) {
      const { parts: at, more } = growCard(parts.map(({ p, n }) => ({ x: p.x, y: p.y, w: p.w, h: p.h, needs: n.words?.tall || 0 })));
      parts.forEach(({ p, n }, i) => { if (at[i].y !== p.y) n.wrap.style.top = at[i].y + 'px'; if (at[i].h !== p.h) n.wrap.style.height = at[i].h + 'px'; });
      if (more) body.style.height = parseFloat(body.style.height) + more + 'px';
    }
  }

  // Long words in a Container that stacks its things get the room they need (grow-stacks.js), in Design too, so it's what people see
  #growStacks(items) {
    const showing = this.narrow ? [] : items.filter((it) => { for (let at = it; at; at = this.items.get(at.props.parent)) if ((at.props.visible === false && !(this.design && isPanel(at))) || this.nodes.get(at.id).wrap.classList.contains('tab-off')) return false; return true; });
    const words = new Map(), measure = [];
    const wide = (it) => { const p = it.props, up = this.items.get(p.parent); return `${p.w} ${p.padding} ${p.align} ${p.border} ${p.layout}${up ? ' in ' + wide(up) : ''}`; };
    for (const it of showing) {
      const n = this.nodes.get(it.id), up = this.items.get(it.props.parent);
      if ((it.kind !== 'text' && it.kind !== 'formatted') || !it.props.text || !up || up.kind === 'repeater' || insideLayout(up.kind, up.props) === 'free') continue;
      const key = `${it.props.text}\0${it.props.style}\0${wide(it)}`;
      if (n.stacked?.key !== key || !n.stacked.tall) measure.push((n.stacked = { key, el: n.inner, tall: 0 }));
      words.set(it.id, n.stacked);
    }
    if (measure.length) wordsHeights(measure.map((m) => m.el)).forEach((tall, i) => { measure[i].tall = tall; });
    const grown = words.size ? growStacks(showing, new Map([...words].map(([id, w]) => [id, w.tall])), this.size, (up) => up.kind === 'repeater' && !this.design) : new Map();
    const boxes = [];
    for (const it of items) {
      const n = this.nodes.get(it.id), now = grown.get(it.id) || 0, p = it.props, up = this.items.get(p.parent);
      if ((n.grown || 0) !== now) {
        n.grown = now;
        const row = up && insideLayout(up.kind, up.props) === 'row' && (up.props.align || 'stretch') === 'stretch';
        if (!row && !(p.fill && n.wrap.classList.contains('in-stack'))) n.wrap.style.height = (now || p.h) + 'px';
      }
      if (n.body && it.kind !== 'repeater') boxes.push({ n, it });
    }
    // no room left below it: what's in it scrolls, so nothing is out of reach
    const holds = new Set(showing.filter((it) => grown.has(it.id)).map((it) => it.props.parent));
    const over = boxes.map(({ n, it }) => holds.has(it.id) && !it.props.scroll && n.body.scrollHeight > n.body.clientHeight + 2);
    boxes.forEach(({ n }, i) => n.body.classList.toggle('cnt-over', over[i]));
  }

  #make(it) {
    const r = RENDER[drawnAs(it)] || RENDER.text;
    const inner = r.make(this.design);
    const wrap = h('div', { class: `w w-${it.kind}`, 'data-id': it.id }, inner);
    return { wrap, inner, body: inner._body || null, kind: it.kind, as: drawnAs(it) };
  }

  #stackInsertBefore(containerId, layout, clientX, clientY, dragId) {
    const body = this.nodes.get(containerId)?.body;
    if (!body) return null;
    const sibs = [...body.children].filter((el) => el.classList.contains('w') && el.dataset.id !== dragId && !el.classList.contains('tab-off'));
    for (const el of sibs) {
      const r = el.getBoundingClientRect();
      const mid = layout === 'row' ? r.left + r.width / 2 : r.top + r.height / 2;
      if ((layout === 'row' ? clientX : clientY) < mid) return el.dataset.id;
    }
    return null;
  }

  #markInsertSibling(beforeId) {
    for (const [id, n] of this.nodes) n.wrap.classList.toggle('drop-before', !!beforeId && id === beforeId);
  }

  sync(items) {
    this.items = new Map(items.map((i) => [i.id, i]));
    const hasChild = new Set();
    for (const it of items) if (it.props.parent) hasChild.add(it.props.parent);

    // Pass 1: create or update all nodes
    for (const it of items) {
      let n = this.nodes.get(it.id);
      if (n && n.as !== drawnAs(it)) { n.wrap.remove(); this.nodes.delete(it.id); n = null; }
      if (!n) { n = this.#make(it); this.nodes.set(it.id, n); }
      if (it.name) n.wrap.dataset.ab = 'widget:' + it.name;
      const p = it.props;
      n.wrap.classList.toggle('hidden', p.visible === false);
      n.wrap.classList.toggle('guest', !!it.home); // on every screen, and made on another one
      n.wrap.classList.toggle('option', !!it.option); // it has One chosen
      n.wrap.classList.toggle('flips', it.flipped !== undefined); // it has Flips
      n.wrap.classList.toggle('flipped', !!it.flipped); // and its back is showing
      n.wrap.classList.toggle('turns', !!it.taps); // and a tap turns it
      n.wrap.classList.toggle('tinted', (!!it.option || it.flipped !== undefined) && !!p.color); // either, and a colour of its own
      n.wrap.classList.toggle('noplayer', it.kind === 'sound' && p.player === false); // plays from events, takes no space
      n.wrap.classList.toggle('nobox', it.kind === 'embed' && p.showBox === false); // headless Embed: runs in background, takes no space
      const writeProps = it.kind === 'tabs' ? { ...p, _hasChildren: hasChild.has(it.id) } : it.kind === 'dropdown' && it.needed ? { ...p, items: p.items, fields: p.fields, _ask: true, ...(this.design ? { value: '' } : {}) } : it.optional && p.label ? { ...p, items: p.items, fields: p.fields, label: `${p.label} (optional)` } : p;
      (RENDER[n.as] || RENDER.text).write(n.inner, it.blanks ? { ...writeProps, _blanks: it.blanks } : this.narrow && it.kind === 'menu' && (p.links || []).reduce((w, l) => w + l.name.length * 9 + 24, 0) > this.narrow.w - EDGE * 2 ? { ...p, look: 'button' } : writeProps);
      drawProblem(n, it);
      if (it.kind === 'dropdown') drawLabel(n, p.label);
      if (!this.design && !!p.disabled !== !!n.off) this.#turnOff(n, !!p.disabled);
      drawOnline(n, p.online);
      // a box, slider or dropdown has no words of its own: a screen reader says its name (MinutesInput: "Minutes Input")
      const field = it.name && (n.inner.matches?.('input, select, textarea') ? n.inner : n.inner.querySelector?.(':scope > input:only-of-type, :scope > select, :scope > textarea, .cbx-text'));
      if (it.kind === 'ticklist' && it.name && !p.label) n.inner.setAttribute('aria-label', spoken(it.name));
      if (field && !field.closest('label')) field.setAttribute('aria-label', (['input', 'dropdown'].includes(it.kind) && p.label) || spoken(it.name));
    }

    // Pass 2: remove deleted nodes (before mounting so stale wrappers don't interfere with order)
    for (const [id, n] of this.nodes) {
      if (!this.items.has(id)) { RENDER[n.kind]?.destroy?.(n.inner); n.wrap.remove(); this.nodes.delete(id); }
    }

    // Pass 3: mount each node into its parent body (or stage root) in items order, and apply flow/free positioning + tab visibility
    const mounted = new Map(); // targetEl -> last mounted child element
    for (const it of items) {
      const n = this.nodes.get(it.id);
      const p = it.props, s = n.wrap.style;
      const parentItem = p.parent ? this.items.get(p.parent) : null;
      const parentNode = p.parent ? this.nodes.get(p.parent) : null;
      const body = this.#bodyFor(it), target = body || this.el;
      const prev = mounted.get(target) || null;
      if (n.wrap.parentElement !== target || n.wrap.previousElementSibling !== prev) {
        if (prev) prev.after(n.wrap);
        else target.prepend(n.wrap);
      }
      mounted.set(target, n.wrap);

      const parentLayout = parentItem ? insideLayout(parentItem.kind, parentItem.props) : 'free';
      const inStack = !!body && parentLayout !== 'free';
      if (inStack) {
        const align = parentItem.props.align || 'stretch';
        n.wrap.classList.add('in-stack');
        s.marginBottom = n.problem && parentLayout === 'column' ? n.problem.offsetHeight + 'px' : ''; // room for the words under it
        n.wrap.classList.toggle('fill-item', !!p.fill);
        s.left = ''; s.top = '';
        if (parentLayout === 'column') {
          s.width = align === 'stretch' ? '100%' : p.w + 'px';
          s.height = p.fill ? '' : (n.grown || p.h) + 'px'; // grown: #growStacks, below
        } else {
          s.width = p.fill ? '' : p.w + 'px';
          s.height = align === 'stretch' ? '100%' : (n.grown || p.h) + 'px';
        }
      } else {
        n.wrap.classList.remove('in-stack', 'fill-item');
        s.marginBottom = ''; s.left = p.x + 'px'; s.top = p.y + 'px'; s.width = p.w + 'px'; s.height = (n.grown || p.h) + 'px';
      }

      if (parentItem?.kind === 'container' && parentItem.flipped !== undefined) n.wrap.classList.toggle('tab-off', !onSide(p, parentItem.flipped));
      else if (parentItem?.kind === 'tabs' && parentNode?.body) {
        const names = tabNames(parentItem.props.tabs);
        const active = parentItem.props.value || names[0] || '';
        const myTab = p.tab || names[0] || '';
        n.wrap.classList.toggle('tab-off', myTab !== active);
      } else {
        n.wrap.classList.remove('tab-off');
      }
    }
    this.#growStacks(items);
    if (this.narrow) this.#layOut(); // which gives words on a card their room too
    else if (!this.design) this.#growCards(items);
    this.panels.draw();
    this.drags?.drawn();
    this.extras?.drawn();
    this.grips?.drawn();
    this.#applySelection();
    // Safari and Firefox say nothing when what had the focus is removed (Chrome sends focusout, above)
    if (this.focused && !this.focused.isConnected) { this.focused = null; if (document.activeElement === document.body || !document.activeElement) this.el.focus({ preventScroll: true }); }
  }

  // the keyboard goes to this thing's own control: the first box to fix in a form
  goTo(id) { if (this.nodes.get(id)?.inner._blanks?.focusFirst()) return; this.nodes.get(id)?.wrap.querySelector('input, textarea, select')?.focus(); }

  // An event turned a control off or on (setEnabled): faded, and the browser stops the mouse, touch, keys and Tab.
  // A button that turns itself off had the keyboard focus, so the app takes it, or keys would stop reaching the app.
  #turnOff(n, off) {
    n.off = off;
    n.wrap.classList.toggle('off', off);
    const control = n.inner.matches('button, input, select, textarea') ? n.inner : n.inner.querySelector('button, input, select, textarea');
    if (!control) return;
    const focused = off && document.activeElement === control;
    control.disabled = off;
    if (focused) this.el.focus({ preventScroll: true });
  }

  // "Send … to Sim": one plain value to an Embed's page. A page has a blank origin of its own, so '*' (it is the only
  // window that can receive it); a website gets it only at its own origin.
  sendToEmbed(id, name, value) {
    const f = this.nodes.get(id)?.inner.querySelector('iframe');
    if (!f?.contentWindow) return;
    let to = '*';
    if (f.getAttribute('sandbox')?.includes('allow-same-origin')) { try { to = new URL(f.src).origin; } catch { return; } }
    f.contentWindow.postMessage({ name, value }, to);
  }

  // App screen size (Web page or Phone).
  setSize(size) {
    if (this.narrow) { this.asked = size; this.seen = null; this.host.scrollTop = 0; return; } // another screen: the next draw lays it out
    if (this.size.w === size.w && this.size.h === size.h && this.size.viewH === size.viewH && this.el.style.width) return;
    this.size = size;
    this.el.style.width = size.w + 'px';
    this.el.style.height = size.h + 'px';
    this.el.classList.toggle('phone', !size.viewH && size.h > size.w);
    this.#applyScale();
  }
  // App theme (light, dark, warm, contrast): CSS variables on .stage[data-theme].
  setTheme(theme) {
    if (theme && theme !== 'light') this.el.dataset.theme = theme;
    else delete this.el.dataset.theme;
  }
  // Shrink the stage to fit the width of `box` (never enlarge unless maxScale allows). Clicks and drags still use app pixels.
  fitTo(box, maxHeight = () => Infinity, maxScale = () => 1) {
    this.fitBox = box;
    this.maxHeight = maxHeight;
    this.maxScale = maxScale;
    // on the next frame: fitting the screen changes the box's own height, and Safari reports a loop when that's done straight away
    if (!this.fitWatch) { // called again when the app moves to another box
      this.fitWatch = new ResizeObserver(() => requestAnimationFrame(() => this.#applyScale()));
      addEventListener('resize', () => this.#applyScale());
    }
    this.fitWatch.disconnect(); this.fitWatch.observe(box);
    this.#applyScale();
  }
  #applyScale() {
    const box = this.fitBox;
    if (box && this.#goNarrow(box)) return;
    const avail = box ? box.clientWidth : this.size.w;
    const cap = this.maxScale ? this.maxScale() : 1;
    const refH = this.size.viewH || this.size.h;
    const scrollable = !!this.size.viewH && this.size.h > this.size.viewH;
    const s = box ? Math.min(cap, avail / this.size.w, this.maxHeight() / refH) : 1;
    this.scale = s > 0 ? s : 1;
    this.el.style.transform = this.scale === 1 ? '' : `scale(${this.scale})`;
    this.inner.style.width = this.size.w * this.scale + 'px';
    this.inner.style.height = this.size.h * this.scale + 'px';
    this.host.style.width = this.size.w * this.scale + 'px';
    this.host.style.height = (scrollable ? Math.min(this.size.h * this.scale, this.maxHeight()) : this.size.h * this.scale) + 'px';
    this.host.style.overflowY = scrollable ? 'auto' : '';
    this.host.style.overflowX = scrollable ? 'hidden' : '';
  }

  // ---- Rearrange on phones (core/phone-layout.js) ----

  // May this screen be rearranged? The player says, as each screen opens, before setSize
  setPhones(on) {
    if (this.phones === !!on) return;
    this.phones = !!on;
    this.#applyScale();
  }
  // Start or stop, as the space changes. Once it's on, a phone's keyboard taking up room doesn't turn it off
  #goNarrow(box) {
    const style = getComputedStyle(box), wide = Math.floor(box.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)), room = this.maxHeight();
    const on = !!this.phones && wide >= 240 && wide <= PHONE_WIDTH && (!!this.narrow || room >= 360);
    if (!on && !this.narrow) return false;
    if (!on) {
      this.narrow = null; this.seen = null;
      this.el.classList.remove('narrow');
      const asked = this.asked;
      this.asked = null; this.size = { w: 0, h: 0 };
      this.setSize(asked);
      this.sync([...this.items.values()]);
      return true;
    }
    if (this.narrow?.w === wide && this.narrow.room === room) return true;
    if (!this.narrow) { this.asked = this.size; this.scale = 1; this.el.style.transform = ''; this.el.classList.add('narrow'); this.el.classList.remove('phone'); }
    this.narrow = { w: wide, room };
    this.sync([...this.items.values()]);
    return true;
  }

  #layOut() {
    const { w: width, room } = this.narrow, kids = new Map(), top = [], panels = [];
    for (const it of this.items.values()) {
      const n = this.nodes.get(it.id), p = it.props;
      n.wrap.classList.remove('in-stack', 'fill-item');
      n.wrap.style.marginBottom = '';
      if (p.visible === false || ['tab-off', 'noplayer', 'nobox'].some((c) => n.wrap.classList.contains(c))) continue;
      if (it.kind === 'text' && !String(p.text ?? '')) { n.wrap.style.width = n.wrap.style.height = '0'; continue; } // no words yet: no gap for them
      const body = this.#bodyFor(it);
      if (body) { if (!kids.has(body)) kids.set(body, []); kids.get(body).push(it); } else if (isPanel(it)) panels.push(it); else top.push(it);
    }
    const lay = (items, to, how) => {
      const r = arrange(items.map(({ id, kind, props: p }) => ({ id, kind, x: p.x, y: p.y, w: p.w, h: p.h, text: p.text, fill: !!p.fill, holds: kids.has(this.nodes.get(id).body) })), { width: to, measure, ...how });
      for (const b of r.places) Object.assign(this.nodes.get(b.id).wrap.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
      return r.height;
    };
    // how tall one is at this width. What's inside it is put in its place on the way
    const measure = ({ id, kind }, w) => {
      const n = this.nodes.get(id), p = this.items.get(id).props, extra = (n.bar?.offsetHeight || 0) + (n.problem?.offsetHeight || 0);
      n.wrap.style.width = w + 'px';
      if (n.body && kids.has(n.body)) {
        const as = insideLayout(kind, p), edge = p.border === false && kind === 'container' ? Math.min(EDGE, Number(p.padding) || 0) : EDGE;
        const bar = kind === 'tabs' ? n.inner.firstChild.offsetHeight : 0;
        return lay(kids.get(n.body), n.body.clientWidth || w, { edge, as }) + bar + 2;
      }
      if (kind === 'repeater' && n.inner._cards) {
        for (const card of n.inner._cards.values()) if (kids.has(card)) card.style.height = lay(kids.get(card), card.clientWidth || w) + 2 + 'px';
      }
      if (['list', 'table', 'repeater', 'gallery', 'formatted'].includes(kind)) { // no taller than what's in it
        let last = kind === 'gallery' ? n.inner._all : n.inner, down = 0;
        do { down += last.scrollTop; last = last.lastElementChild; } while (last?.matches('.tbl-scroll, table, tbody, .gal-all') && last.lastElementChild);
        const full = last ? last.getBoundingClientRect().bottom - n.inner.getBoundingClientRect().top + down + 10 : p.h;
        return (kind === 'formatted' ? full : Math.min(full, Math.max(p.h, 360), Math.max(260, room * 0.55))) + extra; // and what's under a long one stays in sight
      }
      if (['image', 'video', 'photo', 'drawing', 'qrcode'].includes(kind)) return p.h * Math.min(1, w / p.w) + extra; // keeps its shape
      if (kind === 'text' || kind === 'button') {
        const key = JSON.stringify([p.text, w]);
        if (n.tallKey !== key) { n.tallKey = key; n.wrap.style.height = 'auto'; n.tall = n.inner.offsetHeight; }
        return kind === 'text' ? Math.max(24, n.tall) : Math.max(44, p.h, n.tall);
      }
      return (kind === 'codebox' ? Math.min(p.h, 420) : p.h) + extra;
    };
    const was = this.asked, height = Math.max(room, lay(top, width, { middle: was.w / 2 }));
    this.size = { w: width, h: height, viewH: room };
    for (const el of [this.el, this.inner]) { el.style.width = width + 'px'; el.style.height = height + 'px'; }
    Object.assign(this.host.style, { width: width + 'px', height: room + 'px', overflowY: height > room ? 'auto' : '', overflowX: 'hidden' });
    for (const it of panels) { const n = this.nodes.get(it.id); n.wrap.classList.remove('panel-shut'); /* opening: its words can't be measured while it's hidden */ n.panelTall = measure(it, width - 16) + PANEL_BAR; } // the panels are put in place after this
    this.#showNew(top);
  }
  // An event showed something that's now further down, such as a form under a list: go to it
  #showNew(top) {
    const before = this.seen;
    this.seen = new Set(top.map((i) => i.id));
    const fresh = before ? top.filter((i) => !before.has(i.id)) : [];
    if (!fresh.some((i) => !['text', 'shape', 'image'].includes(i.kind))) return;
    const at = Math.min(...fresh.map((i) => parseFloat(this.nodes.get(i.id).wrap.style.top)));
    if (at < this.host.scrollTop || at > this.host.scrollTop + this.narrow.room - 120) this.host.scrollTo({ top: at - EDGE, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // the arrows to press for Moves with keys (ui/stage-behaviours.js), or null
  setArrows(want) { this.extras?.arrows(want); }

  // Pick mode: the next click on an item calls cb(id) instead of acting like a user click.
  setPick(cb) { this.pick = cb || null; this.el.classList.toggle('picking', !!cb); }

  setSelected(id) { this.selected = id; this.#applySelection(); }

  #applySelection() {
    if (this.design) this.panels.draw(); // a panel shows while it, or something in it, is chosen
    for (const [id, n] of this.nodes) {
      const on = this.design && id === this.selected;
      n.wrap.classList.toggle('sel', on);
      const handle = n.wrap.querySelector('.handle');
      if (on && !handle) n.wrap.append(h('div', { class: 'handle', title: 'Drag to resize' }));
      if (!on && handle) handle.remove();
    }
  }

  // an object's picture now (Drawing, Photo): a data: URL, or null
  snapshot(id) { const n = this.nodes.get(id); return (n && RENDER[n.kind]?.snapshot?.(n.inner)) || null; }

  clear() { this.drags?.clear(); this.extras?.clear(); this.nodes.forEach((n) => { RENDER[n.kind]?.destroy?.(n.inner); n.wrap.remove(); }); this.nodes.clear(); this.items.clear(); }
}
