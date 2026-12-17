// Reusable, host-independent Web Component. Keep the Tutorials pilot copy identical.
// JSXGraph is supplied by the host so this module needs no framework or network.
export function registerLinearGraph(JXG) {
  if (customElements.get('wp-linear-graph')) return;
  const number = (value, fallback) => value == null || !Number.isFinite(Number(value)) ? fallback : Number(value);
  const slope = (value) => Math.max(-5, Math.min(5, number(value, 1)));
  class LinearGraph extends HTMLElement {
    static observedAttributes = ['slope', 'intercept'];
    get slope() { return slope(this.getAttribute('slope')); }
    set slope(value) { this.setAttribute('slope', String(slope(value))); }
    get intercept() { return number(this.getAttribute('intercept'), 1); }
    set intercept(value) { this.setAttribute('intercept', String(number(value, 1))); }
    evaluate(x) { return this.slope * x + this.intercept; }

    connectedCallback() {
      if (this.observer) return;
      Object.assign(this.style, { display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '6px', gap: '4px', background: 'white', color: '#172235', border: '1px solid #cad2df', borderRadius: '8px', overflow: 'hidden', font: '13px system-ui' });
      const plot = document.createElement('div');
      plot.style.cssText = 'position:relative;overflow:hidden;flex:1;min-height:0;width:100%;touch-action:auto';
      plot.setAttribute('role', 'img');
      const label = document.createElement('label');
      label.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:24px;flex-shrink:0';
      const range = document.createElement('input');
      range.type = 'range'; range.min = '-5'; range.max = '5'; range.step = 'any';
      range.setAttribute('aria-label', 'Slope');
      range.style.cssText = 'flex:1;min-width:0;accent-color:#2563eb';
      const equation = document.createElement('output');
      equation.style.cssText = 'white-space:nowrap;font-variant-numeric:tabular-nums';
      label.append('Slope', range, equation);
      this.replaceChildren(plot, label);
      this.plot = plot; this.range = range; this.equation = equation;
      range.addEventListener('input', (event) => {
        event.stopPropagation();
        this.slope = Number(range.value);
        this.dispatchEvent(new CustomEvent('slope-change', { detail: { slope: this.slope }, bubbles: true, composed: true }));
      });
      this.observer = new ResizeObserver(() => {
        const w = plot.clientWidth, h = plot.clientHeight;
        if (!w || !h) return;
        if (!this.board) {
          this.board = JXG.JSXGraph.initBoard(plot, {
            boundingbox: [-5, 5, 5, -5], axis: true, keepaspectratio: true,
            showCopyright: false, showNavigation: false, pan: { enabled: false },
            zoom: { enabled: false }, resize: { enabled: false }, keyboard: { enabled: false },
          });
          this.board.create('functiongraph', [(x) => this.evaluate(x)], { strokeColor: '#2563eb', strokeWidth: 2.5, highlight: false });
        } else if (w !== this.lastWidth || h !== this.lastHeight) {
          this.board.resizeContainer(w, h, true);
        }
        this.lastWidth = w; this.lastHeight = h;
      });
      this.observer.observe(plot);
      this.attributeChangedCallback();
    }

    attributeChangedCallback() {
      if (!this.range) return;
      this.range.value = this.slope;
      const c = this.intercept;
      const equation = 'y = ' + this.slope + 'x' + (c < 0 ? ' − ' : ' + ') + Math.abs(c);
      this.equation.textContent = equation;
      this.plot.setAttribute('aria-label', 'Line graph: ' + equation);
      this.board?.update();
    }

    disconnectedCallback() {
      this.observer?.disconnect();
      this.observer = null;
      if (this.board) JXG.JSXGraph.freeBoard(this.board);
      this.board = null; this.range = null; this.plot = null; this.equation = null;
      this.replaceChildren();
    }
  }
  customElements.define('wp-linear-graph', LinearGraph);
}
