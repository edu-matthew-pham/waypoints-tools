### Why an Embed is needed & trade-offs

1. **Core/Extension gap:** Core components (`box`, `drawing`, `button`) and the `charts` extension cannot run a continuous, gravity-driven harmonic pendulum animation on an HTML Canvas with real-time swing physics and period calculation. Using a custom `embed` for just the pendulum canvas keeps the controls, data logging (`Readings` table), and bar chart in native App Builder components.
2. **Trade-offs:** Because this app includes an `embed`, it can no longer be shared via a `#play=` share link — it must be shared as a standalone `.html` export or `.app.zip`. In addition, the pendulum simulation inside `PendulumSim` is maintained as HTML/JS rather than App Builder Design/Blocks.

```markdown
# App Pendulum Lab

- size: web
- theme: light
- extension charts
- uploaded page PendulumSim
- variable currentGravity = 9.8
- variable currentPeriod = 2.01
- table Readings: trial, gravity (number), period (number)

---

# Screen Home

- Main: container; x: 16; y: 16; width: 768; height: 568; layout: "column"; gap: 10; padding: 12
- HeaderRow: container; width: 744; height: 34; layout: "row"; gap: 10; align: "stretch"; in: Main
- Title: text "Pendulum Lab"; width: 390; height: 30; in: HeaderRow
- Readout: text "Gravity: 9.8 m/s² | Period: 2.01 s"; width: 344; height: 30; in: HeaderRow; fill: yes
- Workspace: container; width: 744; height: 500; layout: "row"; gap: 12; in: Main; fill: yes
- LeftCol: container; width: 370; height: 500; layout: "column"; gap: 10; in: Workspace
- Sim: embed; width: 370; height: 390; page: "PendulumSim"; sends: "period"; listens: "gravity"; show box: yes; in: LeftCol
- BtnRow: container; width: 370; height: 48; layout: "row"; gap: 8; in: LeftCol
- EarthBtn: button "Earth (9.8)"; width: 118; height: 44; colour: "#2563eb"; in: BtnRow
- MoonBtn: button "Moon (1.6)"; width: 118; height: 44; colour: "#64748b"; in: BtnRow
- RecordBtn: button "Record"; width: 118; height: 44; colour: "#16a34a"; in: BtnRow; fill: yes
- StatusText: text "Pick Earth or Moon, then click Record."; width: 370; height: 28; in: LeftCol
- DataTabs: tabs; width: 362; height: 500; tabs: "Chart, Readings"; layout: "column"; gap: 10; padding: 10; in: Workspace; fill: yes
- PeriodChart: chart; width: 340; height: 420; shows: Readings; chartType: "bar"; xField: "trial"; yField: "period"; in: DataTabs; tab: "Chart"; fill: yes
- ReadingsTable: table; width: 340; height: 370; shows: Readings; columns: "trial, gravity, period"; in: DataTabs; tab: "Readings"; fill: yes
- ClearBtn: button "Clear readings"; width: 340; height: 40; colour: "#dc2626"; in: DataTabs; tab: "Readings"

## Screen starts
- currentGravity = 9.8
- Send gravity = 9.8 to Sim
- Readout.text = "Gravity: {currentGravity} m/s² | Period: {currentPeriod} s"

## Sim sends period
- currentPeriod = Sim.period
- Readout.text = "Gravity: {currentGravity} m/s² | Period: {currentPeriod} s"

## EarthBtn clicked
- currentGravity = 9.8
- Send gravity = 9.8 to Sim
- StatusText.text = "Switched to Earth gravity (9.8 m/s²)"

## MoonBtn clicked
- currentGravity = 1.6
- Send gravity = 1.6 to Sim
- StatusText.text = "Switched to Moon gravity (1.6 m/s²)"

## RecordBtn clicked
### currentPeriod == 0
- Toast "Wait for the simulation to report a period first"
### Else
- Add row to Readings: trial = "#{count(Readings) + 1} ({currentGravity})", gravity = currentGravity, period = currentPeriod
- StatusText.text = "Recorded {count(Readings)} reading(s)"
- Toast "Recorded {currentPeriod} s at {currentGravity} m/s²"

## ClearBtn clicked
- Clear Readings
- StatusText.text = "Cleared readings"
```

```html
<!-- embed: PendulumSim -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pendulum Simulation</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      overflow: hidden;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
  </style>
</head>
<body>
  <canvas id="sim"></canvas>
  <script>
    const canvas = document.getElementById('sim');
    const ctx = canvas.getContext('2d');

    const LENGTH_M = 1.0;
    const AMPLITUDE_RAD = 0.42;
    let gravity = 9.8;
    let period = calcPeriod(gravity);
    let phase = 0;
    let lastTime = performance.now();

    function calcPeriod(g) {
      return 2 * Math.PI * Math.sqrt(LENGTH_M / Math.max(g, 0.1));
    }

    function sendPeriod() {
      period = calcPeriod(gravity);
      const rounded = Number(period.toFixed(2));
      window.parent.postMessage({ name: 'period', value: rounded }, '*');
    }

    function setGravity(nextG) {
      const parsed = Number(nextG);
      if (!Number.isFinite(parsed) || parsed <= 0) return;
      gravity = parsed;
      sendPeriod();
    }

    window.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.name === 'gravity' && data.value !== undefined) {
        setGravity(data.value);
      } else if (data.message === 'gravity' && data.value !== undefined) {
        setGravity(data.value);
      } else if (data.gravity !== undefined) {
        setGravity(data.gravity);
      }
    });

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    function draw(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const omega = Math.sqrt(gravity / LENGTH_M);
      phase += omega * dt;
      const angle = AMPLITUDE_RAD * Math.cos(phase);

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Background grid accent
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      const pivotX = w / 2;
      const pivotY = 56;
      const rodPx = Math.min(w * 0.48, h - 120);
      const bobX = pivotX + rodPx * Math.sin(angle);
      const bobY = pivotY + rodPx * Math.cos(angle);

      // Reference vertical dashed line
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX, pivotY + rodPx + 24);
      ctx.stroke();
      ctx.restore();

      // Support bar
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pivotX - 70, pivotY);
      ctx.lineTo(pivotX + 70, pivotY);
      ctx.stroke();

      // Rod
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      // Pivot pin
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Pendulum bob
      ctx.fillStyle = gravity > 5 ? '#2563eb' : '#64748b';
      ctx.beginPath();
      ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Telemetry HUD
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText(`g = ${gravity.toFixed(1)} m/s²`, 14, h - 36);
      ctx.fillText(`Period T = ${period.toFixed(2)} s`, 14, h - 16);
      ctx.fillStyle = '#64748b';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`L = ${LENGTH_M.toFixed(1)} m`, w - 14, h - 16);
      ctx.textAlign = 'left';

      requestAnimationFrame(draw);
    }

    sendPeriod();
    requestAnimationFrame(draw);
  </script>
</body>
</html>
```
