Here is the complete solution for the Pendulum Lab app with the custom HTML Embed widget, Earth/Moon gravity buttons, Record button, and live readings table/chart, following all App Builder event text and 3-layer priority rules.

### Explanation of Core/Extension Gap & Trade-offs
1. **Core/Extension Gap:** App Builder's Core and Chart extension provide great UI, layout containers, tables, buttons, and live bar/line charts, but do not include a real-time 2D physics simulation canvas for oscillating a pendulum based on dynamic gravity ($g$). An `embed` widget is required to run the custom HTML5/JS pendulum physics simulation canvas and bridge values bidirectionally via `postMessage`.
2. **Trade-offs:** The app can no longer use a `#play=` share link (it must be shared as a standalone `.html` export or `.app.zip`), and the embedded simulation code is raw HTML/JS rather than native App Builder design/blocks.

***

```markdown
# App PendulumLab

- size: web
- theme: light
- extension charts
- table Readings: gravity (number), period (number)

  | gravity | period |
  |---|---|
  | 9.8 | 2.01 |

---

# Screen Home

- MainLayout: container; width: 800; height: 600; layout: "row"; gap: 0; padding: 0
- LeftPanel: container; width: 380; height: 600; layout: "column"; gap: 12; padding: 16; in: MainLayout
- RightPanel: container; width: 420; height: 600; layout: "column"; gap: 12; padding: 16; in: MainLayout
- TitleText: text "Pendulum Lab"; width: 348; height: 32; in: LeftPanel
- Sim: embed; width: 348; height: 260; page: "PendulumSim"; sends: gravity; listens: period; in: LeftPanel
- ControlsLayout: container; width: 348; height: 80; layout: "row"; gap: 10; align: center; justify: center; in: LeftPanel
- EarthBtn: button "Earth (9.8)"; width: 160; height: 44; colour: "#3b82f6"; in: ControlsLayout
- MoonBtn: button "Moon (1.6)"; width: 160; height: 44; colour: "#10b981"; in: ControlsLayout
- ActionLayout: container; width: 348; height: 60; layout: "row"; gap: 10; align: center; justify: center; in: LeftPanel
- RecordBtn: button "Record Reading"; width: 348; height: 44; colour: "#8b5cf6"; in: ActionLayout
- PeriodReadout: text "Period: 2.01s"; width: 348; height: 28; in: LeftPanel
- ChartView: chart; width: 388; height: 260; shows: Readings; chartType: "bar"; xField: "gravity"; yField: "period"; in: RightPanel
- ReadingsTable: table; width: 388; height: 280; shows: Readings; in: RightPanel

## Screen starts
- Send gravity = 9.8 to Sim

## EarthBtn clicked
- Send gravity = 9.8 to Sim

## MoonBtn clicked
- Send gravity = 1.6 to Sim

## Sim sends period
- PeriodReadout.text = "Period: {Sim.period}s"

## RecordBtn clicked
- Add row to Readings: gravity = if(Sim.period > 4.0, 1.6, 9.8), period = Sim.period
- Toast "Reading recorded!"
```

```html
<!-- embed: PendulumSim -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      margin: 0;
      background: #f8fafc;
      font-family: system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
      overflow: hidden;
    }
    canvas {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
    }
  </style>
</head>
<body>
  <canvas id="simCanvas" width="320" height="200"></canvas>
  <script>
    const canvas = document.getElementById('simCanvas');
    const ctx = canvas.getContext('2d');

    let g = 9.8;
    let length = 120; // pixels
    let angle = Math.PI / 4;
    let omega = 0;
    let alpha = 0;
    
    let lastTime = performance.now();

    window.addEventListener("message", (e) => {
      if (e.data && e.data.name === "gravity") {
        g = Number(e.data.value) || 9.8;
      }
    });

    function update(dt) {
      // Simple pendulum physics: alpha = -(g / L) * sin(theta)
      alpha = (- (g * 50) / length) * Math.sin(angle);
      omega += alpha * dt;
      omega *= 0.995; // slight damping
      angle += omega * dt;
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = 30;

      const x = cx + length * Math.sin(angle);
      const y = cy + length * Math.cos(angle);

      // Draw rod
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw bob
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, 2 * Math.PI);
      ctx.fillStyle = "#3b82f6";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1d4ed8";
      ctx.stroke();
    }

    let accumulatedTime = 0;
    let reportTimer = 0;

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      update(dt);
      draw();

      reportTimer += dt;
      if (reportTimer > 0.2) {
        reportTimer = 0;
        // Calculate theoretical period T = 2 * pi * sqrt(L / g)
        // Scaled here to match simulation pixels
        const periodVal = Number((2 * Math.PI * Math.sqrt((length / 50) / g)).toFixed(2));
        parent.postMessage({ name: "period", value: periodVal }, "*");
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  </script>
</body>
</html>
```
