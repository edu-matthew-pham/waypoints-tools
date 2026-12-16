Here is the complete Pendulum Lab app prototype requested in `prompt-pendulum-embed.txt`.

### Core/Extension Gap & Trade-offs
1. **Core/Extension Gap:** App Builder's core components and chart extensions do not include a real-time physics simulation (solving pendulum motion equations and rendering animated harmonic oscillation on a Canvas). Therefore, an `embed` widget with an HTML5 Canvas simulation is required.
2. **Trade-offs:** The app cannot use a `#play=` share link; it must be exported as a standalone `.html` export or `.app.zip`, and the embedded simulation is written in HTML/JS rather than App Builder Design/Blocks.

```markdown
# App PendulumLab

- size: web
- theme: light
- extension charts
- uploaded page PendulumSim
- variable currentPeriod = 2.0
- variable currentGravity = 9.8
- table Readings: gravity (number), period (number)

  | gravity | period |
  |---|---|
  | 9.8 | 2.0 |

---

# Screen Home

- MainContainer: container; width: 768; height: 568; layout: "row"; gap: 16; padding: 16; x: 16; y: 16
- LeftCol: container; width: 360; height: 536; layout: "column"; gap: 12; in: MainContainer
- Title: text "Pendulum Lab"; width: 336; height: 32; in: LeftCol
- SimEmbed: embed; width: 336; height: 220; page: "PendulumSim"; sends: "period"; listens: "gravity"; in: LeftCol
- ControlsRow: container; width: 336; height: 46; layout: "row"; gap: 8; in: LeftCol
- EarthBtn: button "Earth (9.8)"; width: 100; height: 42; in: ControlsRow
- MoonBtn: button "Moon (1.6)"; width: 100; height: 42; in: ControlsRow
- RecBtn: button "Record"; width: 118; height: 42; in: ControlsRow
- PeriodText: text "Period: 2.00 s"; width: 336; height: 28; in: LeftCol

- RightCol: container; width: 360; height: 536; layout: "column"; gap: 12; in: MainContainer
- ChartTitle: text "Readings Chart"; width: 336; height: 28; in: RightCol
- ReadingsChart: chart; width: 336; height: 240; shows: Readings; chartType: "bar"; xField: "gravity"; yField: "period"; in: RightCol
- ReadingsTable: table; width: 336; height: 220; shows: Readings; columns: "gravity, period"; in: RightCol

## Screen starts
- Send gravity = 9.8 to SimEmbed

## EarthBtn clicked
- Send gravity = 9.8 to SimEmbed
- currentGravity = 9.8

## MoonBtn clicked
- Send gravity = 1.6 to SimEmbed
- currentGravity = 1.6

## SimEmbed sends period
- currentPeriod = SimEmbed.value
- PeriodText.text = "Period: {SimEmbed.value} s"

## RecBtn clicked
- Add row to Readings: gravity = currentGravity, period = currentPeriod
- Toast "Reading recorded!"
```

```html
<!-- embed: PendulumSim -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { margin: 0; background: #f8fafc; font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; }
    canvas { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  </style>
</head>
<body>
  <canvas id="simCanvas" width="336" height="180"></canvas>
  <script>
    const canvas = document.getElementById('simCanvas');
    const ctx = canvas.getContext('2d');

    let g = 9.8;
    let length = 1.0; // meters (scaled for display)
    let theta = Math.PI / 4; // initial angle
    let omega = 0; // angular velocity
    let alpha = 0; // angular acceleration
    let dt = 0.05;

    // Listen for gravity from App Builder
    window.addEventListener('message', (event) => {
      if (event.data && typeof event.data.gravity === 'number') {
        g = event.data.gravity;
      }
    });

    function update() {
      // Pendulum differential equation: alpha = -(g / L) * sin(theta)
      alpha = -(g / length) * Math.sin(theta);
      omega += alpha * dt;
      theta += omega * dt;

      // Calculate theoretical period T = 2 * PI * sqrt(L / g)
      let period = 2 * Math.PI * Math.sqrt(length / g);

      // Send period back to App Builder periodically
      if (Math.random() < 0.2) {
        window.parent.postMessage({ type: 'period', value: Number(period.toFixed(2)) }, '*');
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      let originX = canvas.width / 2;
      let originY = 30;
      let scale = 110; // pixels per meter
      
      let bobX = originX + scale * length * Math.sin(theta);
      let bobY = originY + scale * length * Math.cos(theta);

      // Draw rod
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw pivot
      ctx.beginPath();
      ctx.arc(originX, originY, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#334155';
      ctx.fill();

      // Draw bob
      ctx.beginPath();
      ctx.arc(bobX, bobY, 16, 0, 2 * Math.PI);
      ctx.fillStyle = '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    function loop() {
      update();
      draw();
      setTimeout(loop, 30);
    }

    loop();
  </script>
</body>
</html>
```
