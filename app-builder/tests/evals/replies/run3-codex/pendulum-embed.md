**Logic overview**
- Earth and Moon select gravity and send that value to the pendulum widget.
- The widget sends the calculated period back. Only the canvas animation and calculation need custom HTML. This app shares as HTML or an app zip.
- Record saves a trial only after the widget has sent a period for the selected gravity. The chart reads the saved table.

```markdown
# App Pendulum Lab
- extension charts
- uploaded page Swing
- variable Gravity = 9.8
- variable Period = 0
- table Readings: trial, gravity (number), period (number)

# Screen Home
- Lab: container; x: 16; y: 16; width: 768; height: 568; layout: "row"; gap: 14; padding: 12
- Controls: container; width: 350; height: 520; layout: "column"; gap: 8; in: Lab
- Sim: embed; width: 330; height: 280; page: "Swing"; sends: "period"; listens: "gravity"; in: Controls
- Earth: button "Earth (9.8)"; width: 330; height: 40; in: Controls
- Moon: button "Moon (1.6)"; width: 330; height: 40; in: Controls
- Record: button "Record"; width: 330; height: 40; in: Controls
- Status: text "Waiting for the pendulum"; width: 330; height: 44; in: Controls
- TrialChart: chart; width: 374; height: 450; shows: Readings; chartType: "bar"; xField: "trial"; yField: "period"; in: Lab

// Clear the previous period when gravity changes so the chart never mixes conditions.
## Earth clicked
- Gravity = 9.8
- Period = 0
- Send gravity = Gravity to Sim

## Moon clicked
- Gravity = 1.6
- Period = 0
- Send gravity = Gravity to Sim

## Sim sends period
- Period = Sim.period
- Status.text = "Period: {Period} s"

// Save one comparable reading at a time once the simulation has answered.
## Record clicked
### Period > 0
- Add row to Readings: trial = "Trial {count(Readings) + 1}", gravity = Gravity, period = Period
### Else
- Status.text = "Wait for the period, then Record."
```

```html
<!-- embed: Swing -->
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Pendulum swing</title>
<style>body{margin:0;background:#f4f7fc}canvas{display:block;width:100%;height:100vh}</style>
<canvas id="swing" width="330" height="280" aria-label="Animated pendulum"></canvas>
<script>
const canvas = document.getElementById('swing');
const ctx = canvas.getContext('2d');
let gravity = 9.8;
const length = 1;
const period = () => 2 * Math.PI * Math.sqrt(length / gravity);
function report() {
  parent.postMessage({ name: 'period', value: Number(period().toFixed(2)) }, '*');
}
window.addEventListener('message', (event) => {
  if (event.source !== parent || event.data?.name !== 'gravity') return;
  const value = Number(event.data.value);
  if (value > 0 && Number.isFinite(value)) {
    gravity = value;
    report();
  }
});
function draw(time) {
  const angle = 0.4 * Math.sin(time / 1000 * (2 * Math.PI / period()));
  const x = 165 + 190 * Math.sin(angle);
  const y = 30 + 190 * Math.cos(angle);
  ctx.clearRect(0, 0, 330, 280);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(165, 30);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, 2 * Math.PI);
  ctx.fill();
  requestAnimationFrame(draw);
}
report();
requestAnimationFrame(draw);
</script>
</html>
```
