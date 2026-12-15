# Three layouts, a Shift key, an optional foot pedal, and an optional joystick, shown in Jam Pad.
# Pad 15 is Shift. Hold it and press:
#   0  scale       (the major scale from KEY: two octaves on pads 0 to 14)
#   1  every note  (KEY + pad number)
#   2  drums       (MPC-style drum kit on MIDI channel 10: cymbals top, toms middle, kick/snare/hat bottom)
#   9  octave down      10 octave up
#   12 key back to C    13 key down a semitone    14 key up a semitone
# Optional foot pedal on GP10 (pin 14) + GND (pin 13) — free on both matrix (GP2–GP9) and Pimoroni (GP4–5, GP17–19):
#   In Scale / Every note: Sustain (MIDI CC 64). In Drums: Kick (note 36). Auto-detects pedal polarity at boot.
# Optional 2-axis joystick on GP26 (X), GP27 (Y), GP16 (click) — set USE_STICK = True when wired:
#   X = Pitch bend, Y = Modulation / vibrato (CC 1), Click = toggle Y between Mod (CC 1) and Filter brightness (CC 74).
# MIDI control changes tell Jam Pad the key, Shift, the layout and the note on each pad, so the player's card works
# as the Pico's display. Needs grid.py (from Any grid) beside it, and adafruit_midi in lib.

import time
import board
import digitalio
import usb_midi
import adafruit_midi
from adafruit_midi.note_on import NoteOn
from adafruit_midi.note_off import NoteOff
from adafruit_midi.control_change import ControlChange
from adafruit_midi.pitch_bend import PitchBend
from grid import Grid

KIND = "matrix"                    # or "pimoroni"
KEY = 60
SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26]
# General MIDI drums, MPC-style row by row (top to bottom):
#   Row 0: crash, ride, cowbell, shaker
#   Row 1: high tom, mid tom, low tom, tambourine
#   Row 2: rim, clap, open hat, low conga
#   Row 3: kick, snare, closed hat, (pad 15 is Shift)
DRUMS = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]
SHIFT_PAD = 15
DRUM_CHANNEL = 9                   # channel 10, counting from 0
PEDAL_PIN = board.GP10             # pin 14 (next to GND on pin 13); set to None to disable
PEDAL_DRUM = 36                    # Kick in drum mode (or 44 for pedal hi-hat)

USE_STICK = False                  # set True when a 2-axis joystick is wired to GP26, GP27, GP16
STICK_X_PIN = board.GP26
STICK_Y_PIN = board.GP27
STICK_BTN_PIN = board.GP16
STICK_DEADZONE = 2200              # ~7% deadzone around centre (0..65535)

midi = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=0)
keys = Grid(KIND)
playing = {}                       # pad -> (note, channel), so each note is let go on the channel it started on
shift = False
layout = 0                         # 0 scale, 1 every note, 2 drums

pedal = None
pedal_rest = True
pedal_down = False
pedal_mode = 0                     # layout when pressed, so releasing after a layout switch still cleans up
pedal_t = 0.0
if PEDAL_PIN is not None:
    pedal = digitalio.DigitalInOut(PEDAL_PIN)
    pedal.direction = digitalio.Direction.INPUT
    pedal.pull = digitalio.Pull.UP
    time.sleep(0.02)
    pedal_rest = pedal.value       # works with both normally-open and normally-closed sustain pedals

stick_x = None
stick_y = None
stick_btn = None
stick_cx = 32768
stick_cy = 32768
stick_bend = 8192
stick_cc_val = 0
stick_y_cc = 1                     # 1 = Modulation (vibrato), 74 = Filter brightness
stick_btn_down = False
stick_btn_t = 0.0
stick_t = 0.0
if USE_STICK:
    import analogio
    stick_x = analogio.AnalogIn(STICK_X_PIN)
    stick_y = analogio.AnalogIn(STICK_Y_PIN)
    stick_btn = digitalio.DigitalInOut(STICK_BTN_PIN)
    stick_btn.direction = digitalio.Direction.INPUT
    stick_btn.pull = digitalio.Pull.UP
    sx = 0
    sy = 0
    for _ in range(8):
        sx += stick_x.value
        sy += stick_y.value
        time.sleep(0.005)
    stick_cx = sx // 8
    stick_cy = sy // 8


def stick_axis(raw, centre):
    """Map raw 0..65535 ADC reading with deadzone to -1.0 .. 1.0."""
    d = raw - centre
    if abs(d) < STICK_DEADZONE:
        return 0.0
    span = (65535 - centre - STICK_DEADZONE) if d > 0 else (centre - STICK_DEADZONE)
    if span <= 0:
        return 0.0
    v = (abs(d) - STICK_DEADZONE) / span
    return max(-1.0, min(1.0, v if d > 0 else -v))


def note_for(k):
    if layout == 0:
        return KEY + SCALE[k]
    if layout == 1:
        return KEY + k
    return DRUMS[k]


def tell_layout():
    """Control change 22 is the layout; 32 to 47 are the notes on pads 0 to 15 (0 = no note), so Jam Pad can draw it."""
    midi.send(ControlChange(22, layout))
    for k in range(16):
        midi.send(ControlChange(32 + k, 0 if k == SHIFT_PAD else note_for(k)))


def tell_key():
    """Control change 20 is the key."""
    midi.send(ControlChange(20, KEY))


def tell_shift():
    """Control change 21 says whether Shift is held. On the Pimoroni, the Shift choices light up while it is."""
    midi.send(ControlChange(21, 1 if shift else 0))
    menu = {SHIFT_PAD: (255, 120, 0), 0: (0, 80, 255), 1: (160, 0, 255), 2: (255, 0, 120),
            9: (0, 180, 255), 10: (255, 200, 0),
            12: (80, 80, 80), 13: (255, 0, 0), 14: (0, 255, 0)}
    for k, colour in menu.items():
        keys.light(k, colour if shift else (0, 0, 0))


tell_key()       # say it all once at the start, so Jam Pad knows straight away
tell_layout()
tell_shift()

while True:
    for k, pressed in keys.events():
        if k == SHIFT_PAD:
            shift = pressed
            tell_shift()
        elif shift:
            if pressed:
                if k in (0, 1, 2):
                    layout = k
                elif k == 9:
                    KEY = max(24, KEY - 12)
                elif k == 10:
                    KEY = min(84, KEY + 12)
                elif k == 12:
                    KEY = 60
                elif k == 13:
                    KEY = max(24, KEY - 1)
                elif k == 14:
                    KEY = min(84, KEY + 1)
                tell_key()
                tell_layout()
        elif pressed:
            ch = DRUM_CHANNEL if layout == 2 else 0
            playing[k] = (note_for(k), ch)
            midi.send(NoteOn(playing[k][0], 100), channel=ch)
        elif k in playing:
            note, ch = playing.pop(k)
            midi.send(NoteOff(note, 0), channel=ch)

    if pedal is not None:
        now = time.monotonic()
        down = pedal.value != pedal_rest
        if down != pedal_down and (now - pedal_t) >= 0.015:
            pedal_t = now
            pedal_down = down
            if down:
                pedal_mode = layout
                if pedal_mode == 2:
                    midi.send(NoteOn(PEDAL_DRUM, 100), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 127))
            else:
                if pedal_mode == 2:
                    midi.send(NoteOff(PEDAL_DRUM, 0), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 0))

    if stick_x is not None:
        now = time.monotonic()
        bdown = not stick_btn.value
        if bdown != stick_btn_down and (now - stick_btn_t) >= 0.03:
            stick_btn_t = now
            stick_btn_down = bdown
            if bdown:
                # Reset current Y CC to neutral before switching between Mod (CC 1) and Filter (CC 74)
                midi.send(ControlChange(stick_y_cc, 0 if stick_y_cc == 1 else 64))
                stick_y_cc = 74 if stick_y_cc == 1 else 1
                stick_cc_val = -1
        if (now - stick_t) >= 0.025:
            stick_t = now
            ax = stick_axis(stick_x.value, stick_cx)
            bend = max(0, min(16383, int(8192 + ax * 8191)))
            if abs(bend - stick_bend) >= 64 or (bend == 8192 and stick_bend != 8192):
                stick_bend = bend
                midi.send(PitchBend(bend))
            ay = stick_axis(stick_y.value, stick_cy)
            if stick_y_cc == 1:
                ccv = max(0, min(127, int(abs(ay) * 127)))
            else:
                ccv = max(0, min(127, int(64 + ay * 63)))
            if abs(ccv - stick_cc_val) >= 2 or (ccv in (0, 64) and stick_cc_val != ccv):
                stick_cc_val = ccv
                midi.send(ControlChange(stick_y_cc, ccv))
