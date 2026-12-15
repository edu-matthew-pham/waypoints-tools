# Jam Pad & Pico Controller — Quick Reference

A printable/scannable cheat sheet for wiring and playing the Pico MIDI controller ([pico/code.py](pico/code.py)) with **Jam Pad** or any standard DAW/synth (GarageBand, Ableton, MuseScore, FluidSynth).

---

## 1. Pico Pin Map (Zero Clashes)

| Accessory | Pico GPIO | Physical Pins | Config in `code.py` |
|---|---|---|---|
| **Pad 1 (left 4×4 matrix)** | `GP2–GP5` (rows), `GP6–GP9` (cols) | Pins `4–7`, `9–12` | `KIND = "matrix"` (via `grid.py`) |
| **Pimoroni / NeoTrellis** *(alt to matrix)* | `GP4` (SDA), `GP5` (SCL) *(+ `GP17–19` LEDs on Pimoroni)* | Pins `6, 7` *(+ `22, 24, 25`)* | `KIND = "pimoroni"` |
| **Pad 2 (right 4×4 matrix, optional)** | `GP12–GP15` (rows), `GP18–GP21` (cols) | Pins `16–17, 19–20`, `24–27` | Auto-detected on first press (`Shift + 7`); `PAD2_ROTATE_180 = True` |
| **Pedal 1 (Sustain / Kick)** | `GP10` + `GND` | Pin `14` + Pin `13` | `PEDAL_PIN = board.GP10` |
| **Pedal 2 (DIY Looper)** | `GP11` + `GND` | Pin `15` + Pin `13` | `PEDAL2_PIN = board.GP11` (`CC 24`, auto-polarity) |
| **Joystick (optional)** | `GP26` (X), `GP27` (Y), `GP16` (click), `3V3` (pin 36!) | Pins `31, 32, 21, 36, 38` | Auto-detected at boot or on click (`USE_STICK = None`) |
| **Spare Knob (reserved)** | `GP28` (ADC2) | Pin `34` | *(reserved)* |

> **Tip:** Pad 1 and Pad 2 use independent `KeyMatrix` scanners, so cheap $2.95 diode-less 4×4 keypads have zero cross-pad ghosting between your left and right hands.

---

## 2. Shift Shortcuts

Hold the **bottom-right pad** (`pad 15` on 4×4, `pad 31` on 8×4) and press a pad on the left 4×4:

| Hold Shift + Pad | Action |
|---|---|
| **0** *(top-left)* | **Scale** — 4×4: 2 octaves C major; 8×4: 1 full octave per row (4 octaves) |
| **1** | **Every note** — chromatic semitones from `KEY` |
| **2** | **Drums / Split** — 4×4: MPC Drum Kit (ch 10); 8×4: Split (left 4×4 Drums, right 4×4 Scale) |
| **3** *(8×4 only)* | **Piano** — 2-octave piano layout (black keys on rows 0 & 2, white keys on rows 1 & 3) |
| **7** | **Toggle 4×4 / 8×4** *(also auto-switches to 8×4 the first time any Pad 2 key is pressed)* |
| **9** | **Octave down** (`KEY - 12`, down to C1 / note 24 — ideal for Bass) |
| **10** | **Octave up** (`KEY + 12`, up to C6 / note 84) |
| **12** | **Reset key to C4** (`KEY = 60`) |
| **13** | **Key down a semitone** (`KEY - 1`) |
| **14** | **Key up a semitone** (`KEY + 1`) |

---

## 3. MPC Drum Pad Layout (Channel 10)

| Row | Col 0 | Col 1 | Col 2 | Col 3 |
|---|---|---|---|---|
| **Row 0 (top)** | Crash (`49`) | Ride (`51`) | Cowbell (`56`) | Shaker (`70`) |
| **Row 1** | High tom (`50`) | Mid tom (`47`) | Low tom (`45`) | Tamb (`54`) |
| **Row 2** | Rim (`37`) | Clap (`39`) | Open hat (`46`) | Low conga (`64`) |
| **Row 3 (bottom)** | **Kick (`36`)** | **Snare (`38`)** | **Closed hat (`42`)** | **Shift** *(or Pedal hat `44` on 8×4 Split)* |

- Hitting **Closed hat** automatically chokes (cuts off) a ringing **Open hat** in both Acoustic (GM) and Electronic (808) kits.

---

## 4. Foot Pedals (`GP10` & `GP11` + `GND`)

Works with any universal momentary keyboard sustain pedal (6.35 mm TS mono jack). Polarity (normally-open or normally-closed) is auto-detected at boot.

- **Pedal 1 (`GP10`):** sends **MIDI CC 64 (Sustain)** in Scale / Every note / Piano / Split, and **Kick (`36`)** in 4×4 Drums mode (change `PEDAL_DRUM = 44` for Pedal Hi-Hat).
- **Pedal 2 (`GP11` — Looper, `CC 24`):** Tap = Record → Play → Overdub → Play; Double-tap = Stop; Hold (0.8 s) = Clear.

---

## 5. Joystick Modes (`GP26` X, `GP27` Y, `GP16` Click)

Set `USE_STICK = True` in `code.py` (and `STICK_Y_INVERT = True` if up/down is reversed). Click the stick (`GP16`) to cycle modes:

| Mode | X-axis (Left / Right) | Y-axis (Up / Down) |
|---|---|---|
| **0 (default): Bend + Mod** | Pitch bend (±2 semitones) | Modulation / vibrato (`CC 1`) |
| **1: Bend + Filter** | Pitch bend (±2 semitones) | Filter brightness (`CC 74`) |
| **2: Momentary Shift** | Left = **Flat (`−1`)**, Right = **Sharp (`+1`)** | Up = **Octave up (`+12`)**, Down = **Octave down (`−12`)** |

---

## 6. MIDI Messages Reference

| MIDI Message | Meaning | Standard DAWs | Jam Pad |
|---|---|---|---|
| Note On/Off (ch 1) | Melodic notes | Plays active track | Plays player's GM/Synth sound + lights shared piano |
| Note On/Off (ch 10) | GM Drums | Plays GM drum kit | Plays Acoustic GM or 808 Electronic drum kit |
| Pitch Bend (`0xE0`) | Pitch bend | Standard bend | Bends GM & Synth notes |
| `CC 1` | Modulation | Vibrato / mod wheel | GM vibrato + Synth LFO; card shows `Mod` |
| `CC 64` | Sustain pedal | Sustain | GM sustain + Synth hold; card shows `Sustain` |
| `CC 74` | Brightness | Filter cutoff | GM filter + Synth low-pass sweep; card shows `Filter` |
| `CC 20 / 21 / 22` | Key / Shift / Layout | Ignored harmlessly | Updates player card display |
| `CC 32–63` | Pad notes `0–31` | Ignored harmlessly | Redraws 4×4 or 8×4 pad on card |
